// SPDX-License-Identifier: AGPL-3.0-or-later
import { render, screen } from "@testing-library/vue";
import { describe, expect, it } from "vitest";

import FormCheckbox from "../../../../app/components/form/checkbox/FormCheckbox.vue";

describe("FormCheckbox", () => {
  it.each([undefined, "custom-id"])(
    "is named by its label when its id is %s",
    (id) => {
      render(FormCheckbox, { props: { id, label: "All day" } });

      expect(screen.getByRole("checkbox", { name: "All day" })).toBeTruthy();
    }
  );
});
