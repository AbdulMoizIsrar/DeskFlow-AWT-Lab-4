import {
  render,
  screen,
  fireEvent,
  renderHook,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Badge, Rows, Navigation } from "../app/ui";
import { Auth } from "../app/widgets";
import { useTickets } from "../app/(desk)/tickets/interactive";
jest.mock("../app/(desk)/tickets/actions", () => ({ createTicket: jest.fn() }));
test("status badge reads naturally", () => {
  render(<Badge value="in_progress" />);
  expect(screen.getByText("in progress")).toBeTruthy();
});
test("empty queue explains result", () => {
  render(<Rows items={[]} />);
  expect(screen.getByText(/No matching/)).toBeTruthy();
});
test("login rejects invalid email", () => {
  render(<Auth />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "bad" },
  });
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByText(/valid email/)).toBeTruthy();
});
test("registration requires company, name and long password", () => {
  render(<Auth register />);
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getAllByText("Required")).toHaveLength(2);
  expect(screen.getByText(/8 characters/)).toBeTruthy();
});
test("only admins see user management", () => {
  const { rerender } = render(<Navigation role="customer" />);
  expect(screen.queryByText("Users")).toBeNull();
  rerender(<Navigation role="admin" />);
  expect(screen.getByText("Users")).toBeTruthy();
});
test("ticket hook fetches filtered API data", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValue({
      ok: true,
      json: async () => ({ total: 2, items: [] }),
    });
  const client = new QueryClient();
  const { result } = renderHook(() => useTickets("status=open"), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(result.current.data?.total).toBe(2));
  expect(fetch).toHaveBeenCalledWith(
    "/api/v1/tickets?status=open",
    expect.anything(),
  );
});
