import { Gender } from '@prisma/client';
import { PHONE_REGEX } from '@fashion-store/shared';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @IsEmail({}, { message: 'validation.emailInvalid' })
  @IsNotEmpty({ message: 'validation.emailRequired' })
  email!: string;

  @IsString({ message: 'validation.passwordRequired' })
  @MinLength(6, { message: 'validation.passwordMin' })
  @IsNotEmpty({ message: 'validation.passwordRequired' })
  password!: string;

  @IsString({ message: 'validation.fullNameRequired' })
  @MinLength(2, { message: 'validation.fullNameMin' })
  @IsNotEmpty({ message: 'validation.fullNameRequired' })
  fullName!: string;

  @IsOptional()
  @IsEnum(Gender, { message: 'validation.genderInvalid' })
  gender?: Gender;

  @IsString({ message: 'validation.phoneRequired' })
  @IsNotEmpty({ message: 'validation.phoneRequired' })
  @Matches(PHONE_REGEX, { message: 'validation.phoneInvalid' })
  phone!: string;

  @IsOptional()
  @IsDateString({}, { message: 'validation.dateOfBirthInvalid' })
  dateOfBirth?: string;

  @IsString({ message: 'validation.roleRequired' })
  @IsNotEmpty({ message: 'validation.roleRequired' })
  roleId!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString({ message: 'validation.fullNameRequired' })
  @MinLength(2, { message: 'validation.fullNameMin' })
  fullName?: string;

  @IsOptional()
  @IsString({ message: 'validation.passwordRequired' })
  @MinLength(6, { message: 'validation.passwordMin' })
  password?: string;

  @IsOptional()
  @IsEnum(Gender, { message: 'validation.genderInvalid' })
  gender?: Gender | null;

  @IsOptional()
  @IsString({ message: 'validation.phoneInvalid' })
  @Matches(PHONE_REGEX, { message: 'validation.phoneInvalid' })
  phone?: string | null;

  @IsOptional()
  @IsDateString({}, { message: 'validation.dateOfBirthInvalid' })
  dateOfBirth?: string | null;

  @IsOptional()
  @IsString({ message: 'validation.roleRequired' })
  roleId?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class QueryUsersDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  roleId?: string;

  @IsOptional()
  @IsString()
  isActive?: string;
}
