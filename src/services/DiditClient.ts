import { DiditCreateSessionResponse } from "#types/diditTypes.js";
import axios from "axios";

export class DiditClient {
  // private HttpClient:
  private static baseUrl = "https://api.didit.app/v1";
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  static async getUserWorkflow(address: string) {
    try {
      const response = await axios.get<DiditCreateSessionResponse>(`${this.baseUrl}/user/${address}`);
      const { data } = response;
      return data;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      throw error;
    }
  }
}
