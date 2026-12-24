import { Button } from "@/components/ui/Button";
import {
  HistoryDrawer,
  type HistoryDrawerProps,
} from "@/components/HistoryDrawer";
import styles from "./Header.module.css";

export function Header(props: HistoryDrawerProps) {
  return (
    <header className={styles.header}>
      <div className={"shell row " + styles.content}>
        <div className={styles.brand}>
          briefly<i>.</i>
        </div>
        <HistoryDrawer {...props} />
        {props.current && (
          <>
            <div className="grow" />
            <Button
              variant="primary"
              disabled={props.disabled}
              onClick={props.reset}
            >
              ＋ Новая встреча
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
