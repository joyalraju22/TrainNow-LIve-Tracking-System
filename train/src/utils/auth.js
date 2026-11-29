export const loginUser = (user, token) => {
  localStorage.setItem(
    "auth",
    JSON.stringify({
      username: user.username,
      loggedIn: true,
      loginTime: Date.now()
    })
  );
  // Store JWT so adminService can authenticate API calls
  if (token) {
    localStorage.setItem("adminToken", token);
  }
};

export const logoutUser = () => {
  localStorage.removeItem("auth");
  localStorage.removeItem("token");
  localStorage.removeItem("adminToken");
  localStorage.removeItem("user");
  localStorage.removeItem("isAdmin");
};

export const isAuthenticated = () => {
  const token = localStorage.getItem("token");
  if (token) return true;
  const auth = JSON.parse(localStorage.getItem("auth") || "{}");
  return auth?.loggedIn === true;
};

export const isUserAdmin = () => {
  return localStorage.getItem("isAdmin") === "true";
};
