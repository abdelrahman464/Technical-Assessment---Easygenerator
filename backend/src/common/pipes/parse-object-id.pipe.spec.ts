import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ParseObjectIdPipe } from './parse-object-id.pipe';

describe('ParseObjectIdPipe', () => {
  const pipe = new ParseObjectIdPipe();

  it('accepts a MongoDB id', () => {
    const id = new Types.ObjectId().toString();
    expect(pipe.transform(id)).toBe(id);
  });

  it('rejects a value that is not a MongoDB id', () => {
    expect(() => pipe.transform('not-an-id')).toThrow(BadRequestException);
    expect(() => pipe.transform('not-an-id')).toThrow('Invalid id.');
  });
});
