import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'validation.emailInvalid' })
  @IsNotEmpty({ message: 'validation.emailRequired' })
  email!: string;

  @IsString({ message: 'validation.passwordRequired' })
  @MinLength(6, { message: 'validation.passwordMin' })
  @IsNotEmpty({ message: 'validation.passwordRequired' })
  password!: string;
}
