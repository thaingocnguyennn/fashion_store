import { Gender } from '@prisma/client';
import { PHONE_REGEX } from '@fashion-store/shared';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @IsString({ message: 'validation.fullNameRequired' })
  @MinLength(2, { message: 'validation.fullNameMin' })
  @IsNotEmpty({ message: 'validation.fullNameRequired' })
  fullName!: string;

  @IsString({ message: 'validation.phoneRequired' })
  @IsNotEmpty({ message: 'validation.phoneRequired' })
  @Matches(PHONE_REGEX, { message: 'validation.phoneInvalid' })
  phone!: string;

  @IsOptional()
  @IsEnum(Gender, { message: 'validation.genderInvalid' })
  gender?: Gender | null;

  @IsOptional()
  @IsDateString({}, { message: 'validation.dateOfBirthInvalid' })
  dateOfBirth?: string | null;
}

export class ChangePasswordDto {
  @IsString({ message: 'validation.currentPasswordRequired' })
  @IsNotEmpty({ message: 'validation.currentPasswordRequired' })
  currentPassword!: string;

  @IsString({ message: 'validation.newPasswordRequired' })
  @MinLength(6, { message: 'validation.passwordMin' })
  @IsNotEmpty({ message: 'validation.newPasswordRequired' })
  newPassword!: string;
}
