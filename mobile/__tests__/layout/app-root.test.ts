const mockLockPhonePortrait = jest.fn();

jest.mock("@/layout/orientation", () => ({ ...jest.requireActual("@/layout/orientation"), lockPhonePortrait: mockLockPhonePortrait }));

test("loading the root layout locks phones to portrait before the first screen", () => {
  jest.isolateModules(() => {
    require("../../app/_layout");
  });
  expect(mockLockPhonePortrait).toHaveBeenCalledTimes(1);
});
