import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { getSettings, updateSettings } from "./settings.service.js";

export const fetchSettings = asyncHandler(async (_req, res) => {
  const data = await getSettings();

  return sendSuccess(res, {
    message: "Settings fetched successfully",
    data
  });
});

export const putSettings = asyncHandler(async (req, res) => {
  const data = await updateSettings(req.body, req.user.id);

  return sendSuccess(res, {
    message: "Settings updated successfully",
    data
  });
});
