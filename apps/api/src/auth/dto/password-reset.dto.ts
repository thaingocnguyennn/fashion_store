import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'validation.emailInvalid' })
  @IsNotEmpty({ message: 'validation.emailRequired' })
  email!: string;
}

export class ResetPasswordDto {
  @IsString({ message: 'validation.resetTokenRequired' })
  @IsNotEmpty({ message: 'validation.resetTokenRequired' })
  token!: string;

  @IsString({ message: 'validation.newPasswordRequired' })
  @MinLength(6, { message: 'validation.passwordMin' })
  @IsNotEmpty({ message: 'validation.newPasswordRequired' })
  newPassword!: string;
}
