// Legacy clients can continue registration without disclosing membership.
export function POST() {
  return Response.json({registered:false},{status:410});
}
