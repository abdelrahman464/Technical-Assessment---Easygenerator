import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { NestFactory } from '@nestjs/core';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Model } from 'mongoose';
import request from 'supertest';
import { configureApp } from '../src/app.setup';
import { User, UserDocument } from '../src/modules/users/schemas/user.schema';

const validUser = {
  email: 'Ada@Example.com',
  name: 'Ada Lovelace',
  password: 'Correct-horse-1',
};

function cookieHeaderOf(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value.join(';') : (value ?? '');
}

describe('Auth API', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let users: Model<UserDocument>;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    if (uri.includes('mongodb.net') || uri.includes('mongodb+srv')) {
      throw new Error('Refusing to run tests against a hosted MongoDB cluster.');
    }
    process.env.MONGODB_URI = uri;

    // ConfigModule reads process.env while AppModule is imported, so this import
    // has to stay after the in-memory URI is assigned.
    const { AppModule } = await import('../src/app.module');
    app = await NestFactory.create(AppModule, { bufferLogs: true, logger: false });
    await configureApp(app);
    await app.init();
    users = app.get<Model<UserDocument>>(getModelToken(User.name));
  });

  after(async () => {
    await app?.close();
    await mongod?.stop();
  });

  beforeEach(async () => {
    await users.deleteMany({});
  });

  it('signs up, sets an httpOnly cookie, and reads the protected profile', async () => {
    const agent = request.agent(app.getHttpServer());
    const signup = await agent.post('/api/auth/signup').send(validUser);

    assert.equal(signup.status, 201);
    assert.equal(typeof signup.body.user.id, 'string');
    assert.equal(signup.body.user.email, 'ada@example.com');
    assert.equal(signup.body.user.name, 'Ada Lovelace');
    assert.equal(signup.body.accessToken, undefined);
    assert.equal(JSON.stringify(signup.body).includes(validUser.password), false);

    const cookieHeader = cookieHeaderOf(signup.headers['set-cookie']);
    assert.match(cookieHeader, /access_token=/);
    assert.match(cookieHeader, /HttpOnly/i);
    assert.match(cookieHeader, /Max-Age=3600/);
    assert.doesNotMatch(cookieHeader, /Secure/i);

    const me = await agent.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.deepEqual(me.body, signup.body.user);

    const stored = await users.findOne({ email: 'ada@example.com' }).select('+passwordHash').exec();
    assert.ok(stored?.passwordHash);
    assert.notEqual(stored.passwordHash, validUser.password);
    assert.equal(await bcrypt.compare(validUser.password, stored.passwordHash), true);

    const token = /access_token=([^;]+)/.exec(cookieHeader)?.[1];
    const bearer = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(bearer.status, 200);
    assert.equal(bearer.body.email, 'ada@example.com');
  });

  it('rejects a duplicate email regardless of case', async () => {
    await request(app.getHttpServer()).post('/api/auth/signup').send(validUser).expect(201);
    const duplicate = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({ ...validUser, email: 'ada@example.com', name: 'Another Name' });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.message, 'An account with this email already exists.');
  });

  it('rejects invalid sign-up fields', async () => {
    const missingNumber = 'letters'.repeat(2);
    const missingSpecial = `${'letters'.slice(0, 7)}2`;
    const cases = [
      { ...validUser, email: 'not-an-email' },
      { ...validUser, name: 'Al' },
      { ...validUser, name: '  Bo ' },
      { ...validUser, password: missingNumber },
      { ...validUser, password: missingSpecial },
      { ...validUser, password: '12345678!' },
      { ...validUser, password: 'Short1!' },
      { ...validUser, passwordHash: 'injected' },
    ];

    for (const body of cases) {
      const response = await request(app.getHttpServer()).post('/api/auth/signup').send(body);
      assert.equal(response.status, 400);
      assert.equal(response.body.statusCode, 400);
    }
  });

  it('signs in and then rejects the profile after logout', async () => {
    await request(app.getHttpServer()).post('/api/auth/signup').send(validUser).expect(201);
    const agent = request.agent(app.getHttpServer());
    const signin = await agent.post('/api/auth/signin').send({
      email: 'ada@example.com',
      password: validUser.password,
    });
    assert.equal(signin.status, 200);
    assert.equal(signin.body.user.email, 'ada@example.com');

    const me = await agent.get('/api/auth/me');
    assert.equal(me.status, 200);

    const logout = await agent.post('/api/auth/logout');
    assert.equal(logout.status, 200);
    assert.deepEqual(logout.body, { success: true });
    const afterLogout = await agent.get('/api/auth/me');
    assert.equal(afterLogout.status, 401);
  });

  it('uses one message for unknown emails and wrong passwords', async () => {
    await request(app.getHttpServer()).post('/api/auth/signup').send(validUser).expect(201);
    const unknown = await request(app.getHttpServer())
      .post('/api/auth/signin')
      .send({ email: 'missing@example.com', password: 'Correct-horse-1' });
    const wrong = await request(app.getHttpServer())
      .post('/api/auth/signin')
      .send({ email: 'ada@example.com', password: 'Wrong-password-1' });

    assert.equal(unknown.status, 401);
    assert.equal(wrong.status, 401);
    assert.equal(unknown.body.message, 'Invalid email or password.');
    assert.equal(wrong.body.message, unknown.body.message);
  });

  it('protects the profile endpoint', async () => {
    const missing = await request(app.getHttpServer()).get('/api/auth/me');
    const garbage = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-token');
    assert.equal(missing.status, 401);
    assert.equal(garbage.status, 401);
  });

  it('exposes health and the API docs', async () => {
    const health = await request(app.getHttpServer()).get('/api/health');
    assert.equal(health.status, 200);
    assert.deepEqual(health.body, { status: 'ok' });

    const docs = await request(app.getHttpServer()).get('/api/docs');
    assert.equal(docs.status, 200);
    assert.equal(docs.text.includes('Swagger') || docs.text.includes('swagger'), true);
  });
});
