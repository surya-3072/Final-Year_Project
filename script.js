import { Amplify } from "aws-amplify";
import {
  confirmResetPassword,
  confirmSignUp,
  getCurrentUser,
  resetPassword,
  signIn,
  signOut,
  signUp,
} from "aws-amplify/auth";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: "ap-south-1_f8krSZSNb",
      userPoolClientId: "13bofbbpvm66broetsd7o3vcml",
      loginWith: { email: true },
    },
  },
});

const registerView = document.getElementById("registerView");
const confirmView = document.getElementById("confirmView");
const loginView = document.getElementById("loginView");
const forgotView = document.getElementById("forgotView");
const homeView = document.getElementById("homeView");
const authLayout = document.querySelector(".auth-layout");
const intro = document.querySelector(".intro");
const footer = document.querySelector("footer");
const heroTitle = document.getElementById("heroTitle");
const heroText = document.getElementById("heroText");

function showPage(page) {
  [registerView, confirmView, loginView, forgotView].forEach(view => view.classList.add("hidden"));
  homeView.classList.add("hidden");
  authLayout.classList.remove("hidden");
  intro.classList.remove("hidden");
  footer.classList.remove("hidden");

  if (page === "register") {
    registerView.classList.remove("hidden");
    heroTitle.innerHTML = "CREATE YOUR<br><em>ACCOUNT.</em>";
    heroText.textContent = "Register to get started with smarter product authenticity checks.";
  } else if (page === "confirm") {
    confirmView.classList.remove("hidden");
    heroTitle.innerHTML = "VERIFY YOUR<br><em>EMAIL.</em>";
    heroText.textContent = "Enter the confirmation code sent to your email address.";
  } else if (page === "login") {
    loginView.classList.remove("hidden");
    heroTitle.innerHTML = "VERIFY WITH<br><em>CONFIDENCE.</em>";
    heroText.textContent = "Sign in to continue to your product authenticity workspace.";
  } else if (page === "forgot") {
    forgotView.classList.remove("hidden");
    heroTitle.innerHTML = "RESET YOUR<br><em>PASSWORD.</em>";
    heroText.textContent = "Enter your registered email address to request password reset instructions.";
  } else if (page === "home") {
    authLayout.classList.add("hidden");
    intro.classList.add("hidden");
    homeView.classList.remove("hidden");
  }
}

async function routeFromHash() {
  const route = location.hash.replace("#", "") || "register";
  const page = ["register", "confirm", "login", "forgot", "home"].includes(route) ? route : "register";

  if (page === "home") {
    try {
      await getCurrentUser();
    } catch {
      if (location.hash.replace("#", "") === "home") {
        const loginMessage = document.getElementById("loginMessage");
        loginMessage.textContent = "Please log in to continue.";
        loginMessage.className = "message";
        location.hash = "login";
      }
      return;
    }

    if (location.hash.replace("#", "") !== "home") return;
  }

  showPage(page);
}
window.addEventListener("hashchange", routeFromHash);
routeFromHash();

document.querySelectorAll(".go-login, #navLogin").forEach(link => link.addEventListener("click", () => {
  location.hash = "login";
}));
document.querySelectorAll(".go-register, #navRegister").forEach(link => link.addEventListener("click", () => {
  location.hash = "register";
}));
document.getElementById("forgotLink").addEventListener("click", () => {
  const forgotEmail = document.getElementById("forgotEmail");
  forgotEmail.value = document.getElementById("loginEmail").value;
  forgotEmail.readOnly = false;
  document.getElementById("resetCodeFields").classList.add("hidden");
  document.getElementById("forgotSubmitButton").innerHTML = "CONTINUE <span>→</span>";
  document.getElementById("forgotMessage").textContent = "";
  document.getElementById("resetCode").value = "";
  document.getElementById("newResetPassword").value = "";
  document.getElementById("resetPasswordConfirmation").value = "";
  passwordResetCodeSent = false;
  location.hash = "forgot";
});

document.getElementById("confirmForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = document.getElementById("confirmEmail").value.trim().toLowerCase();
  const confirmationCode = document.getElementById("confirmationCode").value.trim();
  const message = document.getElementById("confirmMessage");
  message.textContent = "";
  message.className = "message";

  if (!validEmail(email) || !confirmationCode) {
    message.textContent = "Enter a valid email address and confirmation code.";
    return;
  }

  try {
    await confirmSignUp({ username: email, confirmationCode });
    document.getElementById("loginEmail").value = email;
    const loginMessage = document.getElementById("loginMessage");
    loginMessage.textContent = "Email confirmed. You can now log in.";
    loginMessage.className = "message success";
    location.hash = "login";
  } catch (error) {
    message.textContent = error.message || "Could not confirm your email. Check the code and try again.";
  }
});

document.querySelectorAll(".show-password").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    button.textContent = show ? "HIDE" : "SHOW";
  });
});

function setError(id, message) {
  document.getElementById(id).textContent = message;
}
function clearRegisterErrors() {
  ["emailError", "passwordError", "confirmError"].forEach(id => setError(id, ""));
}
function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function passwordProblem(password) {
  if (password.length < 8) return "Password must contain at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Include at least one special character.";
  return "";
}

document.getElementById("registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  clearRegisterErrors();
  const registerMessage = document.getElementById("registerMessage");
  registerMessage.textContent = "";
  registerMessage.className = "message";
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password = document.getElementById("regPassword").value;
  const confirm = document.getElementById("confirmPassword").value;
  let valid = true;

  if (!validEmail(email)) { setError("emailError", "Enter a valid email address."); valid = false; }
  const pError = passwordProblem(password);
  if (pError) { setError("passwordError", pError); valid = false; }
  if (!confirm) { setError("confirmError", "Please confirm your password."); valid = false; }
  else if (password !== confirm) { setError("confirmError", "Passwords do not match."); valid = false; }
  if (!valid) return;

  try {
    const { nextStep } = await signUp({
      username: email,
      password,
      options: { userAttributes: { email } },
    });
    document.getElementById("regPassword").value = "";
    document.getElementById("confirmPassword").value = "";

    if (nextStep.signUpStep === "CONFIRM_SIGN_UP") {
      document.getElementById("confirmEmail").value = email;
      document.getElementById("confirmationCode").value = "";
      location.hash = "confirm";
      return;
    }

    document.getElementById("loginEmail").value = email;
    document.getElementById("loginPassword").value = "";
    const loginMessage = document.getElementById("loginMessage");
    loginMessage.textContent = "Registration complete. You can now log in.";
    loginMessage.className = "message success";
    location.hash = "login";
  } catch (error) {
    registerMessage.textContent = error.message || "Unable to create your account. Please try again.";
  }
});

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  document.getElementById("loginMessage").textContent = "";
  document.getElementById("loginMessage").className = "message";
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;
  let valid = true;
  if (!validEmail(email)) {
    setError("loginEmailError", "Enter a valid registered email address.");
    valid = false;
  } else setError("loginEmailError", "");
  if (!password) {
    setError("loginPasswordError", "Enter your password.");
    valid = false;
  } else setError("loginPasswordError", "");
  if (!valid) return;

  try {
    const result = await signIn({ username: email, password });
    if (result.isSignedIn) {
      location.hash = "home";
      return;
    }

    if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
      document.getElementById("confirmEmail").value = email;
      document.getElementById("confirmationCode").value = "";
      location.hash = "confirm";
      return;
    }

    document.getElementById("loginMessage").textContent =
      `Additional sign-in step required (${result.nextStep.signInStep}); this form does not support it yet.`;
  } catch (error) {
    document.getElementById("loginMessage").textContent = error.message || "Unable to sign in. Check your email and password.";
  }
});

let passwordResetCodeSent = false;

document.getElementById("forgotForm").addEventListener("submit", async event => {
  event.preventDefault();
  const emailInput = document.getElementById("forgotEmail");
  const email = emailInput.value.trim().toLowerCase();
  const message = document.getElementById("forgotMessage");
  message.textContent = "";
  message.className = "message";

  if (!validEmail(email)) {
    message.textContent = "Enter a valid email address.";
    return;
  }

  if (!passwordResetCodeSent) {
    try {
      const { nextStep } = await resetPassword({ username: email });
      if (nextStep.resetPasswordStep === "CONFIRM_RESET_PASSWORD_WITH_CODE") {
        passwordResetCodeSent = true;
        emailInput.readOnly = true;
        document.getElementById("resetCodeFields").classList.remove("hidden");
        document.getElementById("forgotSubmitButton").innerHTML = "RESET PASSWORD <span>→</span>";
        message.textContent = "If an account can be reset, a code has been sent to its email address.";
        message.className = "message success";
        return;
      }

      message.textContent = "Follow the password reset instructions sent to your email.";
      message.className = "message success";
    } catch (error) {
      message.textContent = error.message || "Unable to start password reset. Please try again.";
    }
    return;
  }

  const confirmationCode = document.getElementById("resetCode").value.trim();
  const newPassword = document.getElementById("newResetPassword").value;
  const passwordConfirmation = document.getElementById("resetPasswordConfirmation").value;
  if (!confirmationCode) {
    message.textContent = "Enter the reset code from your email.";
    return;
  }
  const passwordError = passwordProblem(newPassword);
  if (passwordError) {
    message.textContent = passwordError;
    return;
  }
  if (newPassword !== passwordConfirmation) {
    message.textContent = "The passwords do not match.";
    return;
  }

  try {
    await confirmResetPassword({ username: email, confirmationCode, newPassword });
    passwordResetCodeSent = false;
    document.getElementById("loginEmail").value = email;
    document.getElementById("loginPassword").value = "";
    const loginMessage = document.getElementById("loginMessage");
    loginMessage.textContent = "Password reset successful. You can now log in.";
    loginMessage.className = "message success";
    location.hash = "login";
  } catch (error) {
    message.textContent = error.message || "Unable to reset your password. Check the code and try again.";
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await signOut();
  location.hash = "login";
});
