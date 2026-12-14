import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import bcrypt from 'bcryptjs';
import { Model } from 'mongoose';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { passwordPolicyError } from './password.policy';
import { User, UserDocument } from './schemas/user.schema';

export type CreateUserInput = {
  email: string;
  name: string;
  password: string;
};

function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<UserDocument>,
    private readonly config: ConfigService,
  ) {}

  async create(input: CreateUserInput): Promise<UserDocument> {
    const policyError = passwordPolicyError(input.password);
    if (policyError) {
      throw new BadRequestException(policyError);
    }

    const passwordHash = await bcrypt.hash(input.password, this.cost());
    try {
      return await this.users.create({
        email: input.email,
        name: input.name,
        passwordHash,
      });
    } catch (error) {
      if (isDuplicateKey(error)) {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<UserDocument | null> {
    return this.users.findOne({ email: email.toLowerCase() }).select('+passwordHash').exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.users.findById(new ParseObjectIdPipe().transform(id)).exec();
  }

  private cost(): number {
    const raw = Number(this.config.get<string | number>('BCRYPT_COST') ?? 12);
    if (!Number.isInteger(raw) || raw < 4 || raw > 15) {
      return 12;
    }
    return raw;
  }
}
