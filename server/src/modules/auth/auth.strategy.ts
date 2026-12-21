import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRole } from '../../common/constants';

export interface JwtPayload {
  sub: number;
  username: string | null;
  roles: UserRole[];
}

/** JWT 校验：只认签名和过期时间，用户状态由业务层按需查库复核。 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('auth.jwtSecret'),
    });
  }

  async validate(payload: JwtPayload) {
    return { id: payload.sub, userId: payload.sub, username: payload.username, roles: payload.roles };
  }
}
