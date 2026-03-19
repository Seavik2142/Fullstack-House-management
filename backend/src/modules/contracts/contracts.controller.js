import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createContract,
  getContractById,
  listContracts,
  updateContract,
  updateContractStatus
} from "./contracts.service.js";

export const getContracts = asyncHandler(async (req, res) => {
  const data = await listContracts({
    status: req.query.status,
    expiringWithin: req.query.expiringWithin ? Number(req.query.expiringWithin) : undefined
  });

  return sendSuccess(res, {
    message: "Contracts fetched successfully",
    data
  });
});

export const getContract = asyncHandler(async (req, res) => {
  const data = await getContractById(req.params.id);

  return sendSuccess(res, {
    message: "Contract fetched successfully",
    data
  });
});

export const postContract = asyncHandler(async (req, res) => {
  const data = await createContract(req.body, req.user.id);

  return sendSuccess(res, {
    status: 201,
    message: "Contract created successfully",
    data
  });
});

export const putContract = asyncHandler(async (req, res) => {
  const data = await updateContract(req.params.id, req.body, req.user.id);

  return sendSuccess(res, {
    message: "Contract updated successfully",
    data
  });
});

export const patchContractStatus = asyncHandler(async (req, res) => {
  const data = await updateContractStatus(req.params.id, req.body.contract_status, req.user.id);

  return sendSuccess(res, {
    message: "Contract status updated successfully",
    data
  });
});
