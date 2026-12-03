/** The signed-in staff member, if their role is one of `roles`; otherwise a 401/403 error. */
function require_(auth, roles) {
  if (!auth || auth.collection().name !== "users") throw new UnauthorizedError("Sign in to continue.");
  if (!roles.includes(auth.getString("role"))) throw new ForbiddenError("Your role cannot do this.");
  return auth;
}

module.exports = { require: require_ };
