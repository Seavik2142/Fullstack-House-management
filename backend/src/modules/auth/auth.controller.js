import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getCurrentUser, loginUser } from "./auth.service.js";

export const login = asyncHandler(async (req, res) => {
  const data = await loginUser(req.body);

  return sendSuccess(res, {
    message: "Login successful",
    data
  });
});

export const me = asyncHandler(async (req, res) => {
  const data = await getCurrentUser(req.user.id);

  return sendSuccess(res, {
    message: "Current user fetched successfully",
    data
  });
});
