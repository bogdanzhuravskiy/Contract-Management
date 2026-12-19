import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLoaderData, useNavigate } from "react-router-dom";
import { request } from "../api";
import Field from "../components/Field";
import { useTitle } from "../useTitle";
import { TEXT_LENGTH, passwordRules, requiredRules } from "../utils";

const Login = () => {
  const { isFirstRun, isReplaced } = useLoaderData();
  useTitle(isFirstRun ? "Перший запуск" : "Вхід");
  const [serverError, setServerError] = useState("");
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: "", login: "", password: "" } });

  const onSubmit = async (data) => {
    try {
      await request("POST", isFirstRun ? "/auth/setup" : "/auth/login", data);
      navigate("/", { replace: true });
    } catch (error) {
      setServerError(error.message);
    }
  };

  return (
    <main className="login">
      <h1>Облік договорів</h1>
      <p className="muted">
        {isFirstRun ? "Перший запуск: створіть обліковий запис власника" : "Вхід у систему"}
      </p>

      <form className="login__form" name="loginForm" onSubmit={handleSubmit(onSubmit)} noValidate>
        {(serverError || isReplaced) && (
          <p className="alert" role="alert">
            {serverError ||
              "Виконано вхід на іншому пристрої. Якщо це були не ви, увійдіть і змініть пароль"}
          </p>
        )}
        {isFirstRun && (
          <Field label="Ім'я" error={errors.name}>
            <input
              autoComplete="name"
              placeholder="Прізвище та ім'я"
              maxLength={TEXT_LENGTH}
              {...register("name", requiredRules)}
            />
          </Field>
        )}
        <Field label="Логін" error={errors.login}>
          <input
            autoComplete="username"
            placeholder={isFirstRun ? "Латиницею, від 3 символів" : "Введіть логін"}
            {...register("login", requiredRules)}
          />
        </Field>
        <Field label="Пароль" error={errors.password}>
          <input
            type="password"
            autoComplete={isFirstRun ? "new-password" : "current-password"}
            placeholder={isFirstRun ? "Від 8 символів" : "Введіть пароль"}
            {...register("password", isFirstRun ? passwordRules : requiredRules)}
          />
        </Field>
        <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
          {isFirstRun ? "Створити" : "Увійти"}
        </button>
        {(serverError) && (
          <span className="hint" style={{fontSize: "14px", textAlign: "center"}}>Забули пароль? Зверніться до администратора</span>
        )}
      </form>
    </main>
  );
};

export default Login;
