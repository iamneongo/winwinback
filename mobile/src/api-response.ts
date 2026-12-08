export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

/** Decode separately from transport so expired sessions remain actionable even
 * when a proxy returns an HTML error page instead of the API's JSON envelope. */
export async function readApiResponse(response: Response): Promise<unknown> {
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      result &&
      typeof result === "object" &&
      "error" in result &&
      typeof result.error === "string"
        ? result.error
        : response.status === 401
          ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
          : "Chưa thể xử lý yêu cầu. Vui lòng thử lại.";
    throw new ApiError(message, response.status);
  }
  if (!result || typeof result !== "object" || Array.isArray(result))
    throw new ApiError(
      "Máy chủ trả về dữ liệu không hợp lệ. Vui lòng thử lại.",
      response.status,
    );
  return result;
}
