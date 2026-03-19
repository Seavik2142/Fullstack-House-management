export const sendSuccess = (res, { status = 200, message = "Success", data = null, meta } = {}) => {
  const payload = {
    success: true,
    message,
    data
  };

  if (meta) {
    payload.meta = meta;
  }

  return res.status(status).json(payload);
};
