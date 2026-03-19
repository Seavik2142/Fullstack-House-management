import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { createRoom, deleteRoom, getRoomById, listRooms, updateRoom } from "./rooms.service.js";

export const getRooms = asyncHandler(async (req, res) => {
  const data = await listRooms({
    search: req.query.search,
    status: req.query.status,
    floor: req.query.floor ? Number(req.query.floor) : undefined
  });

  return sendSuccess(res, {
    message: "Rooms fetched successfully",
    data
  });
});

export const getRoom = asyncHandler(async (req, res) => {
  const data = await getRoomById(req.params.id);

  return sendSuccess(res, {
    message: "Room fetched successfully",
    data
  });
});

export const postRoom = asyncHandler(async (req, res) => {
  const data = await createRoom(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Room created successfully",
    data
  });
});

export const putRoom = asyncHandler(async (req, res) => {
  const data = await updateRoom(req.params.id, req.body, req.user.id);

  return sendSuccess(res, {
    message: "Room updated successfully",
    data
  });
});

export const removeRoom = asyncHandler(async (req, res) => {
  const data = await deleteRoom(req.params.id, req.user.id);

  return sendSuccess(res, {
    message: "Room deleted successfully",
    data
  });
});
