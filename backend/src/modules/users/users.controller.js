import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createUser,
  listUsers,
  resetUserPassword,
  updateUser,
  updateUserStatus
} from "./users.service.js";

export const getUsers = asyncHandler(async (_req, res) => {
  const data = await listUsers();

  return sendSuccess(res, {
    message: "Users fetched successfully",
    data
  });
});

export const postUser = asyncHandler(async (req, res) => {
  const data = await createUser(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "User created successfully",
    data
  });
});

export const putUser = asyncHandler(async (req, res) => {
  const data = await updateUser(req.params.id, req.body, req.user.id);

  return sendSuccess(res, {
    message: "User updated successfully",
    data
  });
});

export const patchUserStatus = asyncHandler(async (req, res) => {
  const data = await updateUserStatus(req.params.id, req.body.is_active, req.user.id);

  return sendSuccess(res, {
    message: "User status updated successfully",
    data
  });
});

export const patchResetPassword = asyncHandler(async (req, res) => {
  const data = await resetUserPassword(req.params.id, req.body.new_password, req.user.id);

  return sendSuccess(res, {
    message: "User password reset successfully",
    data
  });
});
