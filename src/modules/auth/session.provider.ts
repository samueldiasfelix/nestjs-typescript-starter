import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { UserService } from '../users/user.service.js';
import type { User } from '../users/user.table.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
  }
}

/** Signs requests in from the session cookie (`__Host-sid`). */
@Injectable()
export class SessionProvider extends SessionCookieProvider<User> {
  constructor(
    private readonly users: UserService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  /** A deleted user ends the session. */
  protected validate(session: SessionRecord) {
    return this.users.findById(session.userId);
  }
}
