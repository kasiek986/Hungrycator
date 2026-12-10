import { describe, expect, it } from "vitest";
import type { Member, Proposal } from "../types";
import { describeVote } from "./voteText";

const members: Member[] = [
  {
    id: "ania",
    firstName: "Ania",
    firstNameGenitive: "Ani",
    fullName: "Ania Kowalska",
    role: "admin",
    color: "#22543a",
  },
  {
    id: "marek",
    firstName: "Marek",
    firstNameGenitive: "Marka",
    fullName: "Marek Nowak",
    role: "member",
    color: "#5b7ba3",
  },
  {
    id: "ola",
    firstName: "Ola",
    firstNameGenitive: "Oli",
    fullName: "Ola Wiśniewska",
    role: "member",
    color: "#c27a4e",
  },
];

function proposal(overrides: Partial<Proposal> = {}): Proposal {
  return {
    id: "proposal-1",
    date: "2026-12-09",
    mealType: "dinner",
    recipeId: "makaron-ze-szpinakiem",
    name: "Makaron ze szpinakiem",
    proposedBy: "marek",
    createdAt: "2026-12-09T12:00:00.000Z",
    votes: [],
    recipe: null,
    summary: {
      yes: 0,
      maybe: 0,
      no: 0,
      pendingMemberIds: ["ania", "marek", "ola"],
    },
    status: "open",
    ...overrides,
  };
}

describe("teksty głosowania", () => {
  it("zachęca do oddania głosu, jeśli głosowanie jest otwarte", () => {
    expect(describeVote(proposal(), members, "ania")).toEqual({
      overline: "Głosowanie trwa",
      title: "Masz ochotę?",
      description: "Nikt jeszcze nie wybrał „Tak”. Oddaj swój głos.",
    });
  });

  it("informuje, gdy obecny głos zamknie głosowanie", () => {
    const current = proposal({
      summary: {
        yes: 2,
        maybe: 0,
        no: 0,
        pendingMemberIds: ["ania"],
      },
      votes: [
        { memberId: "marek", value: "yes", votedAt: "2026-12-09T12:00:00Z" },
        { memberId: "ola", value: "yes", votedAt: "2026-12-09T12:01:00Z" },
      ],
    });

    expect(describeVote(current, members, "ania").description).toBe(
      "Marek i Ola są na „Tak”. Twój głos zamknie głosowanie.",
    );
  });

  it.each([
    ["accepted", "Jemy to dziś!"],
    ["rejected", "Tym razem nie"],
  ] as const)("pokazuje wynik zakończonego głosowania: %s", (status, title) => {
    expect(describeVote(proposal({ status }), members, "ania")).toMatchObject({
      overline: "Głosowanie zakończone",
      title,
    });
  });
});
