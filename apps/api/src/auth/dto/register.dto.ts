import { PHONE_REGEX } from '@fashion-store/shared';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'validation.fullNameRequired' })
  @MinLength(2, { message: 'validation.fullNameMin' })
  @IsNotEmpty({ message: 'validation.fullNameRequired' })
  fullName!: string;

  @IsEmail({}, { message: 'validation.emailInvalid' })
  @IsNotEmpty({ message: 'validation.emailRequired' })
  email!: string;

  @IsString({ message: 'validation.passwordRequired' })
  @MinLength(6, { message: 'validation.passwordMin' })
  @IsNotEmpty({ message: 'validation.passwordRequired' })
  password!: string;

  @IsString({ message: 'validation.phoneRequired' })
  @IsNotEmpty({ message: 'validation.phoneRequired' })
  @Matches(PHONE_REGEX, { message: 'validation.phoneInvalid' })
  phone!: string;
}
