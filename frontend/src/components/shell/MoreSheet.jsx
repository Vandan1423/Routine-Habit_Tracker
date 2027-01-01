import { NavLink } from "react-router-dom";
import { MORE } from "./navigation";
import Dialog from "../ui/Dialog";
import Icon from "../ui/Icon";
import useCommands from "../../hooks/useCommands";
import styles from "./MoreSheet.module.css";

const MoreSheet = ({ open, onOpenChange }) => {
    const { openMenu, preloadMenu } = useCommands();

    return (
        <Dialog open={open} onOpenChange={onOpenChange} presentation="sheet" title="More">
            <ul className={styles.links}>
                {MORE.map(({ id, path, preload, icon, label }) => (
                    <li key={id}>
                        <NavLink to={path} className={styles.link} onPointerDown={preload} onClick={() => onOpenChange(false)}>
                            <Icon name={icon} size={20} className={styles.linkIcon} />
                            <span className={styles.linkLabel}>{label}</span>
                            <Icon name="chevron-right" className={styles.chevron} />
                        </NavLink>
                    </li>
                ))}
                <li>
                    <button
                        type="button"
                        className={styles.link}
                        aria-haspopup="dialog"
                        onPointerDown={preloadMenu}
                        onClick={() => {
                            onOpenChange(false);
                            openMenu();
                        }}
                    >
                        <Icon name="search" size={20} className={styles.linkIcon} />
                        <span className={styles.linkLabel}>Jump to</span>
                        <Icon name="chevron-right" className={styles.chevron} />
                    </button>
                </li>
            </ul>
        </Dialog>
    );
};

export default MoreSheet;
