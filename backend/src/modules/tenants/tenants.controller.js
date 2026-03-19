import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createTenant,
  deleteTenant,
  getTenantById,
  listTenants,
  updateTenant
} from "./tenants.service.js";

export const getTenants = asyncHandler(async (req, res) => {
  const data = await listTenants({ search: req.query.search });

  return sendSuccess(res, {
    message: "Tenants fetched successfully",
    data
  });
});

export const getTenant = asyncHandler(async (req, res) => {
  const data = await getTenantById(req.params.id);

  return sendSuccess(res, {
    message: "Tenant fetched successfully",
    data
  });
});

export const postTenant = asyncHandler(async (req, res) => {
  const data = await createTenant(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Tenant created successfully",
    data
  });
});

export const putTenant = asyncHandler(async (req, res) => {
  const data = await updateTenant(req.params.id, req.body, req.user.id);

  return sendSuccess(res, {
    message: "Tenant updated successfully",
    data
  });
});

export const removeTenant = asyncHandler(async (req, res) => {
  const data = await deleteTenant(req.params.id, req.user.id);

  return sendSuccess(res, {
    message: "Tenant deleted successfully",
    data
  });
});
