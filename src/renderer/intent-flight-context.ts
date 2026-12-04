// SPDX-License-Identifier: Apache-2.0

"use client";

import React from "react";

/**
 * True while createNCRuntime is awaiting a handler. NCButton reads this
 * to disable itself (spec Open Question 2: silent drop is not acceptable).
 */
export const IntentFlightContext = React.createContext(false);

/**
 * React context that carries `setFocusedId` to the input components.
 * An input component calls `setFocusedId` when its field gets focus.
 * `NCRenderer` provides the context and restores that focus after a tree
 * commit. Outside a provider, the default `setFocusedId` does nothing.
 */
export const FocusFieldContext = React.createContext<{
  setFocusedId: (id: string | null) => void;
}>({ setFocusedId: () => {} });
