import * as Select from "@radix-ui/react-select";
import styles from "./AssigneeSelect.module.css";

type Props = {
  owners: string[];
  value: string;
  onChange: (value: string) => void;
};

export function AssigneeSelect({ owners, value, onChange }: Props) {
  // Radix reserves the empty string for clearing the selection.
  const options = ["", ...owners];
  return (
    <Select.Root
      value={String(options.indexOf(value))}
      onValueChange={(key) => onChange(options[Number(key)])}
    >
      <Select.Trigger
        aria-label="Исполнитель"
        className={styles.trigger}
        data-filtered={!!value}
      >
        <Select.Value />
        <Select.Icon asChild>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="m4 6 4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className={styles.menu}
          position="popper"
          align="end"
          sideOffset={6}
          collisionPadding={12}
        >
          <Select.Viewport>
            {options.map((owner, index) => (
              <Select.Item
                key={owner}
                value={String(index)}
                className={styles.option}
              >
                <Select.ItemText>{owner || "Все исполнители"}</Select.ItemText>
                <Select.ItemIndicator aria-hidden="true">
                  ✓
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
