"use client";

import {
  ReactNodeViewRenderer,
} from "@tiptap/react";

import { ArcanaImage } from "./image-extension";

import ArcanaImageNodeView from "./image-node-view";

export const ArcanaImageVisual = ArcanaImage.extend({
  addNodeView() {
    return ReactNodeViewRenderer(
      ArcanaImageNodeView
    );
  },
});