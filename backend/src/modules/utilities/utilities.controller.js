import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { createUtility, listUtilities, updateUtility } from "./utilities.service.js";

export const getUtilities = asyncHandler(async (req, res) => {
  const data = await listUtilities({
    billing_month: req.query.billing_month,
    room_id: req.query.room_id ? Number(req.query.room_id) : undefined
  });

  return sendSuccess(res, {
    message: "Utility readings fetched successfully",
    data
  });
});

export const postUtility = asyncHandler(async (req, res) => {
  const data = await createUtility(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Utility reading created successfully",
    data
  });
});

export const putUtility = asyncHandler(async (req, res) => {
  const data = await updateUtility(req.params.id, req.body, req.user.id);

  return sendSuccess(res, {
    message: "Utility reading updated successfully",
    data
  });
});
