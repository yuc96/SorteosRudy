export type AdminUser = {
  id: string;
  username: string;
  passwordHash: string;
  role: "admin";
  createdAt: Date;
};
