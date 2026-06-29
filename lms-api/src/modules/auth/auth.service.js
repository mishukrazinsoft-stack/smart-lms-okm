const jwt = require("jsonwebtoken");
const { z } = require("zod");
const prisma = require("../../config/prisma");
const env = require("../../config/env");
const ApiError = require("../../utils/apiError");
const { hashPassword, comparePassword } = require("../../utils/password");

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["ADMIN", "INSTRUCTOR", "STUDENT"]).optional()
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(payload) {
  const data = registerSchema.parse(payload);

  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) {
    throw new ApiError(409, "Email already registered.");
  }

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      role: data.role || "STUDENT",
      passwordHash: await hashPassword(data.password)
    },
    select: { id: true, name: true, email: true, role: true, createdAt: true }
  });

  return {
    user,
    token: signToken(user)
  };
}

async function login(payload) {
  const data = loginSchema.parse(payload);

  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const matched = await comparePassword(data.password, user.passwordHash);
  if (!matched) {
    throw new ApiError(401, "Invalid email or password.");
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    },
    token: signToken(user)
  };
}

module.exports = {
  register,
  login
};
