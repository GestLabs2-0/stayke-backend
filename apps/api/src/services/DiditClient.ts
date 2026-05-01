import axios from "axios";

import { DIDIT_KEYS, FRONTEND_URL } from "#constants.js";
import { User } from "#database/models/UserEntity.js";
import { DiditCreateSessionResponse } from "#types/diditTypes.js";

export class DiditClientBuilder {
  private API_KEY: string;
  // private HttpClient:
  private baseUrl = "https://verification.didit.me/v3";
  private workflowId: string;

  constructor(API_KEY: string, workflowId: string) {
    this.API_KEY = API_KEY;
    this.workflowId = workflowId;
  }

  async getUserWorkflow(user: User) {
    try {
      const response = await axios.post<DiditCreateSessionResponse>(
        `${this.baseUrl}/session/`,
        {
          callback: `${FRONTEND_URL}/profile`,
          vendor_data: user.wallet,
          workflow_id: this.workflowId,
        },
        {
          headers: {
            "x-api-key": this.API_KEY,
          },
        },
      );
      const { data } = response;
      return data;
    } catch (error) {
      console.error("Error fetching user profile:", error);
      throw error;
    }
  }
}

export default new DiditClientBuilder(DIDIT_KEYS.API_KEY, DIDIT_KEYS.WORKFLOW_ID);
