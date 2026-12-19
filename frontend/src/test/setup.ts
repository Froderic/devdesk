import "@testing-library/jest-dom/vitest"; // adds toBeInTheDocument, toHaveTextContent...
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => cleanup()); // unmount what each test rendered, like @AfterEach
