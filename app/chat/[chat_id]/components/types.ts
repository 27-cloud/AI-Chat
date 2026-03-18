"use client";

export type TextPart = {
  type?: string;
  text?: string;
};

export type ChatMessage = {
  id?: string;
  role?: string;
  content?: string;
  parts?: TextPart[];
};

export type DbMessage = {
  id?: number;
  role: string;
  content?: string;
};
