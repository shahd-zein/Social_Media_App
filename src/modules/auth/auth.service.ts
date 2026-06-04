import {
  LoginDto,
  SignUpDto,
  type ConfirmEmailDto,
  type ResendConfirmEmailDto,
} from "./auth.dto";
import type { IUser } from "../../common/interfaces";

import {
  BadRequestException,
  conflictException,
  NotFoundException,
} from "../../common/exceptions";

import { UserRepository } from "../../DB/repository";

import {
  compareHash,
  generateEncryption,
  generateHash,
} from "../../common/utils/security";

import { emailEvent, emailTemplate, sendEmail } from "../../common/utils/email";
import { EmailEnum, ProviderEnum } from "../../common/enums";

import { createNumberOtp } from "../../common/utils/otp";
import { TokenService, RedisService, redisService } from "../../common/service";
import type { ILoginResponse } from "./auth.entity";
import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { CLIENT_ID } from "../../config/config";

export class AuthenticationService {
  private readonly userRepository: UserRepository;
  private readonly redis: RedisService;
  private readonly tokenService: TokenService;

  constructor() {
    this.userRepository = new UserRepository();
    this.tokenService = new TokenService();
    this.redis = redisService;
  }

  /* =========================
      SEND EMAIL OTP
  ========================= */
  private async sendEmailOtp({
    email,
    subject,
    title,
  }: {
    email: string;
    subject: EmailEnum;
    title: string;
  }): Promise<void> {
    const isBlockedTTL = await this.redis.ttl(
      this.redis.blockOtpKey({ email, subject }),
    );

    if (isBlockedTTL > 0) {
      throw new BadRequestException(
        `sorry we can't request new OTP while you are blocked, please try again after ${isBlockedTTL} seconds`,
      );
    }

    const remainingOtpTTL = await this.redis.ttl(
      this.redis.otpKey({ email, subject }),
    );

    if (remainingOtpTTL > 0) {
      throw new BadRequestException(
        `sorry we can't request new OTP while current OTP still active, please try again after ${remainingOtpTTL} seconds`,
      );
    }

    const maxTrial = await this.redis.get(
      this.redis.maxAttemptOtpKey({ email, subject }),
    );

    if (+maxTrial >= 3) {
      await this.redis.set({
        key: this.redis.blockOtpKey({ email, subject }),
        value: 1,
        ttl: 7 * 60,
      });

      throw new BadRequestException("you have reached the max trial");
    }

    const code = createNumberOtp();
    console.log("SET KEY:", this.redis.otpKey({ email, subject }));
    console.log("🔥 SET EMAIL:", email);
    console.log("🔥 SET SUBJECT:", subject);
    console.log("🔥 SET KEY:", this.redis.otpKey({ email, subject }));

    await this.redis.set({
      key: this.redis.otpKey({ email, subject }),
      value: await generateHash({
        plaintext: `${code}`,
      }),
      ttl: 120,
    });

    emailEvent.emit("sendEmail", async () => {
      await sendEmail({
        to: email,
        subject,
        html: emailTemplate({
          code,
          title,
        }),
      });

      await this.redis.incr(
        this.redis.maxAttemptOtpKey({
          email,
          subject,
        }),
      );
    });
  }
  //signup with email and password
  public async signup({
    firstName,
    lastName,
    password,
    phone,
    email,
  }: SignUpDto): Promise<IUser> {
    const checkUserExist = await this.userRepository.findOne({
      filter: { email },
      projection: "email",
      options: { lean: true },
    });

    if (checkUserExist) {
      throw new conflictException("Email already exists");
    }

    const user = await this.userRepository.createOne({
      data: {
        email,
        firstName,
        lastName,
        password,
        // password: await generateHash({
        //   plaintext: password,
        // }),

        phone: phone ? await generateEncryption(phone) : undefined,
      },
    });

    if (!user) {
      throw new BadRequestException("Fail to create user");
    }

    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Verify Email",
    });

    return user.toJSON();
  }

  public async confirmEmail({ email, otp }: ConfirmEmailDto) {
    // console.log(
    //   "GET KEY:",
    //   this.redis.otpKey({
    //     email,
    //     subject: EmailEnum.CONFIRM_EMAIL,
    //   }),
    // );
    const hashOtp = await this.redis.get(
      this.redis.otpKey({
        email,
        subject: EmailEnum.CONFIRM_EMAIL,
      }),
    );
    // console.log({ hashOtp });

    if (!hashOtp) {
      throw new NotFoundException("Otp Not found");
    }

    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM,
      },
      projection: undefined,
      options: undefined,
    });
    if (!account) {
      throw new NotFoundException("Fail to find matching account");
    }
    if (!(await compareHash({ plaintext: otp, cipherText: hashOtp }))) {
      throw new NotFoundException("Otp Not found");
    }
    account.confirmEmail = new Date();

    await account.save();

    await this.redis.deleteKey(
      await this.redis.keys(
        this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL }),
      ),
    );
    return;
  }

  /* =========================
        RESEND CONFIRMEMAIL
========================= */
  public async resendConfirmEmail({ email }: ResendConfirmEmailDto) {
    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM,
      },
      projection: undefined,
      options: undefined,
    });
    // console.log({ account });

    if (!account) {
      throw new NotFoundException("Fail to find matchinisBlockedTTL g account");
    }

    await this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Verify Email",
    });
    return;
  }

  /* =========================
        LOGIN
========================= */
  public async login(
    inputs: LoginDto,
    issuer: string,
  ): Promise<ILoginResponse> {
    const { email, password } = inputs;

    const user = await this.userRepository.findOne({
      filter: {
        email,
        provider: ProviderEnum.SYSTEM,
        confirmEmail: { $exists: true },
      },
      projection: undefined,
      options: undefined,
    });

    // console.log("USER:", user);

    if (!user) {
      throw new NotFoundException("Invalid login credentials");
    }

  //   console.log("PASSWORD FROM REQUEST:", password);
  // console.log("HASH FROM DB:", user.password);

    const isMatch = await compareHash({
      plaintext: password,
      cipherText: user.password,
    });


  // console.log("IS MATCH:", isMatch);
    // console.log({
    //   enteredPassword: password,
    //   storedHash: user.password,
    //   isMatch,
    // });

    if (!isMatch) {
      throw new NotFoundException("Invalid login credentials");
    }

    return await this.tokenService.createLoginCredentials(user, issuer);
  }

  /* =========================
  GOOGLE VERIFY FUNCTION
========================= */
  private async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();

    const ticket = await client.verifyIdToken({
      idToken,
      audience: CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload?.email_verified) {
      throw new BadRequestException("Google account not verified");
    }

    return payload;
  }

  /* =========================
  GOOGLE LOGIN
========================= */
  async loginWithGmail(idToken: string, issuer: string) {
    const payload = await this.verifyGoogleAccount(idToken);

    const user = await this.userRepository.findOne({
      filter: {
        email: payload.email as string,
        provider: ProviderEnum.GOOGLE,
      },
      projection: undefined,
      options: undefined,
    });

    if (!user) {
      throw new NotFoundException("Not registered account");
    }

    return await this.tokenService.createLoginCredentials(user, issuer);
  }

  /* =========================
  GOOGLE SIGNUP
========================= */
  async signupWithGmail(idToken: string, issuer: string) {
    const payload = await this.verifyGoogleAccount(idToken);

    const checkExist = await this.userRepository.findOne({
      filter: { email: payload.email as string },
      projection: undefined,
      options: undefined,
    });

    if (checkExist) {
      if (checkExist.provider != ProviderEnum.GOOGLE) {
        throw new conflictException("Invalid login provider");
      }

      return {
        status: 200,
        credentials: await this.loginWithGmail(idToken, issuer),
      };
    }

    const user = await this.userRepository.createOne({
      data: {
        firstName: payload.given_name as string,
        lastName: payload.family_name as string,
        email: payload.email as string,
        profilePicture: payload.picture as string,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      },
    });

    return {
      status: 201,
      credentials: await this.tokenService.createLoginCredentials(user, issuer),
    };
  }

  /* =========================
      SEND FORGOT PASSWORD OTP
  ========================= */
  public async requestForgotPasswordOtp(inputs: { email: string }) {
    const { email } = inputs;

    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: true },
        provider: ProviderEnum.SYSTEM,
      },
      projection: "email",
      options: { lean: true },
    });

    if (!account) {
      throw new NotFoundException("Fail to find matching account");
    }

    const code = createNumberOtp();

    const key = this.redis.otpKey({
      email,
      subject: EmailEnum.FORGOT_PASSWORD,
    });

    await this.redis.set({
      key,
      value: await generateHash({ plaintext: `${code}` }),
      ttl: 120,
    });

    emailEvent.emit("sendEmail", async () => {
      await sendEmail({
        to: email,
        subject: EmailEnum.FORGOT_PASSWORD,
        html: emailTemplate({
          code,
          title: "Reset Code",
        }),
      });
    });

    return;
  }

  /* =========================
        VERIFY FORGOT PASSWORD OTP
  ========================= */
  public async verifyForgotPasswordOtp(inputs: { email: string; otp: string }) {
    const { email, otp } = inputs;

    const key = this.redis.otpKey({
      email,
      subject: EmailEnum.FORGOT_PASSWORD,
    });

    const hashOtp = await this.redis.get(key);

    if (!hashOtp) {
      throw new NotFoundException("Expired OTP");
    }

    const isValid = await compareHash({
      plaintext: otp,
      cipherText: hashOtp,
    });

    if (!isValid) {
      throw new conflictException("Invalid OTP");
    }

    return true;
  }

  /* =========================
        RESET FORGOT PASSWORD
  ========================= */
  public async resetForgotPasswordOtp(inputs: {
    email: string;
    otp: string;
    password: string;
  }) {
    const { email, otp, password } = inputs;

    await this.verifyForgotPasswordOtp({ email, otp });

    const user = await this.userRepository.findOneAndUpdate({
      filter: {
        email,
        confirmEmail: { $exists: true },
        provider: ProviderEnum.SYSTEM,
      },
      update: {
        password: await generateHash({ plaintext: password }),
        changeCredentialsTime: new Date(),
      },
      options: { new: true },
    });

    if (!user) {
      throw new NotFoundException("account not exists");
    }

    const tokenKeys = await this.redis.keys(
      this.redis.baseRevokeTokenKey(user._id),
    );

    const otpKeys = await this.redis.keys(
      this.redis.otpKey({
        email,
        subject: EmailEnum.FORGOT_PASSWORD,
      }),
    );

    await this.redis.deleteKey([...tokenKeys, ...otpKeys]);

    return;
  }
}

export default new AuthenticationService();
