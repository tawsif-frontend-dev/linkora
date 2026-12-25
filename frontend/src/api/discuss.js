import { request } from "./base.js";

export const listDiscussions = (topic, page, signal) =>
  request(`/discussions?topic=${topic}&page=${page}`, { signal });
export const getDiscussion = (id, signal) => request(`/discussions/${id}`, { signal });
export const createDiscussion = (body, token) => request("/discussions", { method: "POST", body, token });
export const addReply = (id, body, token) =>
  request(`/discussions/${id}/replies`, { method: "POST", body: { body }, token });
export const deleteDiscussion = (id, token) => request(`/discussions/${id}`, { method: "DELETE", token });
