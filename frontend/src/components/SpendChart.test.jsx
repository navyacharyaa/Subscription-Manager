import { render } from "@testing-library/react";
import SpendChart from "./SpendChart";

test("renders a responsive chart without throwing", () => {
  const data = [
    { key: "ott", name: "OTT", value: 948, count: 2 },
    { key: "music", name: "Music", value: 119, count: 1 },
  ];
  const { container } = render(<SpendChart data={data} />);

  const wrapper = container.querySelector(".recharts-responsive-container, .recharts-wrapper");
  expect(wrapper).toBeInTheDocument();
});
