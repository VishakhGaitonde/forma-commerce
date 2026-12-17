export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };
export const route = (fn) => (req, res, next) => Promise.resolve(fn(req,res,next)).catch(next);
export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) fail(400, result.error.issues.map(i => i.message).join('; '));
  return result.data;
}
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.status === 413) return res.status(413).json({message:'Request is too large.'});
  if (error.code === 11000) return res.status(409).json({message:'That record already exists.'});
  if (error.name === 'VersionError') return res.status(409).json({message:'The cart changed. Refresh and try again.'});
  if (error.name === 'ValidationError' || error.name === 'CastError' || error.type === 'entity.parse.failed')
    return res.status(400).json({message:'Invalid request data.'});
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error('Request failed:', error.message);
  return res.status(status).json({message:status === 500 ? 'Something went wrong. Please try again.' : error.message});
}
