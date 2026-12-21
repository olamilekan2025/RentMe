import { Request, Response } from "express";

import {
  getPublicAgentBySlug,
  listPublicAgents,
} from "../services/agent-public.service";

// GET /api/v1/agents
export async function listAgents(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));

    const result = await listPublicAgents({
      search:
        typeof req.query.search === "string" && req.query.search.trim()
          ? req.query.search.trim().slice(0, 100)
          : undefined,
      location:
        typeof req.query.location === "string" && req.query.location.trim()
          ? req.query.location.trim().slice(0, 100)
          : undefined,
      verified:
        req.query.verified === "true" || req.query.verified === "false"
          ? req.query.verified
          : undefined,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("List public agents error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve agents.",
    });
  }
}

// GET /api/v1/agents/:slug
export async function getAgent(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const slug =
      typeof req.params.slug === "string"
        ? req.params.slug.trim().slice(0, 140)
        : "";

    const agent = slug ? await getPublicAgentBySlug(slug) : null;

    if (!agent) {
      res.status(404).json({
        success: false,
        message: "Agent not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: { agent },
    });
  } catch (error) {
    console.error("Get public agent error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve this agent.",
    });
  }
}
