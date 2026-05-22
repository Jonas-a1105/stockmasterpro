import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { CommonService } from '../common/common.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly common: CommonService,
  ) {}

  async login(loginDto: LoginDto) {
    const { email, username, password } = loginDto;

    // Build OR conditions, filtering out undefined/empty values
    const orConditions: any[] = [];
    if (email) orConditions.push({ email });
    if (username) orConditions.push({ username });

    if (orConditions.length === 0) {
      throw new UnauthorizedException('Debe proporcionar email o usuario');
    }

    const user = await this.prisma.users.findFirst({
      where: {
        OR: orConditions,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload = { sub: user.id, email: user.email, role: user.role };

    await this.common.logAudit(user.id, 'LOGIN_USUARIO', 'SISTEMA', {
      email: user.email,
      role: user.role,
      nombre: user.nombre,
    });

    return {
      token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        role: user.role,
      },
    };
  }

  async register(registerDto: RegisterDto) {
    const { nombre, email, password, role } = registerDto;

    const existingUser = await this.prisma.users.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('El email ya está registrado');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await this.prisma.users.create({
      data: {
        nombre,
        email,
        password: hashedPassword,
        role: role || 'VENDEDOR',
        createdAt: new Date().toISOString(),
      },
    });

    await this.common.logAudit(null, 'REGISTRO_USUARIO', 'SISTEMA', {
      nombre,
      email,
      role: user.role,
      userId: user.id,
    });

    return {
      id: user.id,
      nombre: user.nombre,
      email: user.email,
      role: user.role,
    };
  }
}
