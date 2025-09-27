import { isAxiosError } from "axios";
import api from "../lib/axios";

/**
 * Consulta una reserva en la hoja "Reservas" por DNI y fecha de check-in.
 * Devuelve toda la fila correspondiente si existe coincidencia.
 */
export async function consultarDni(dni: string, checkInDate: string) {
  try {
    const response = await api.get(`/reserva/reserva-dni/${dni}/${checkInDate}`);
    return response.data; // { status: "found", data: [...] } o { status: "not_found" }
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      throw new Error(error.response.data.message || "Error al consultar el DNI");
    } else {
      throw new Error("Error desconocido al consultar el DNI");
    }
  }
}

export async function consultarReservasPorDia(date: string) {
  try {
    const response = await api.get(`/reserva/reservas-dia/${date}`);
    return response.data; // { status: "ok", total, data: [...] } o { status: "not_found", data: [] }
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.message || "Error al consultar reservas del día"
      );
    } else {
      throw new Error("Error desconocido al consultar reservas del día");
    }
  }
}

export async function consultarReservasActivasPorDni(dni: string) {
  try {
    const response = await api.get(`/reserva/reservas-activas/${dni}`);
    return response.data; // { status: "ok", total, data: [...] } o { status: "not_found", data: [] }
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.message || "Error al consultar reservas activas"
      );
    } else {
      throw new Error("Error desconocido al consultar reservas activas");
    }
  }
}

export async function consultarNoticiasProximas() {
  try {
    const response = await api.get("/reserva/noticias/proximas");
    return response.data; // { status: "ok", data: [...] }
  } catch (error) {
    if (isAxiosError(error) && error.response) {
      throw new Error(
        error.response.data.message || "Error al consultar las noticias próximas"
      );
    } else {
      throw new Error("Error desconocido al consultar las noticias próximas");
    }
  }
}