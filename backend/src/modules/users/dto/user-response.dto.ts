import { ApiProperty } from '@nestjs/swagger';

type UserLike = {
  id?: string;
  _id?: { toString(): string };
  email: string;
  name: string;
};

export class UserResponseDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  id!: string;

  @ApiProperty({ example: 'ada@example.com' })
  email!: string;

  @ApiProperty({ example: 'Ada Lovelace' })
  name!: string;

  static from(user: UserLike): UserResponseDto {
    const id = user.id ?? user._id?.toString();
    if (!id) {
      throw new Error('User is missing an id.');
    }
    const dto = new UserResponseDto();
    dto.id = id;
    dto.email = user.email;
    dto.name = user.name;
    return dto;
  }
}
