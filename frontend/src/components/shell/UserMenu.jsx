import { useNavigate } from "react-router-dom";
import Avatar from "./Avatar";
import { MORE } from "./navigation";
import Icon from "../ui/Icon";
import Menu from "../ui/Menu";
import useAuth from "../../hooks/useAuth";
import useCommands from "../../hooks/useCommands";
import { cx } from "../../lib/cx";
import { displayNameOf } from "../../lib/person";
import { goKey, KEYS } from "../../lib/shortcuts";
import styles from "./UserMenu.module.css";

const UserMenu = ({ compact = false }) => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { openMenu } = useCommands();

    const name = displayNameOf(user);
    const email = user?.email && user.email !== name ? user.email : null;

    const trigger = (
        <button
            type="button"
            className={cx(styles.user, compact && styles.compact)}
            aria-label={`Account: ${name}`}
        >
            <Avatar user={user} />
            {!compact && (
                <>
                    <span className={styles.name}>{name}</span>
                    <Icon name="more" className={styles.dots} />
                </>
            )}
        </button>
    );

    return (
        <Menu
            trigger={trigger}
            side={compact ? "right" : "top"}
            align={compact ? "end" : "start"}
            className={styles.menu}
        >
            <div className={styles.who}>
                <span className={styles.whoName}>{name}</span>
                {email && <span className={styles.whoEmail}>{email}</span>}
            </div>
            <Menu.Separator />
            {MORE.map((item) => (
                <Menu.Item
                    key={item.id}
                    icon={item.icon}
                    shortcut={goKey(item)}
                    onPointerEnter={item.preload}
                    onSelect={() => navigate(item.path)}
                >
                    {item.label}
                </Menu.Item>
            ))}
            <Menu.Item icon="search" shortcut={KEYS.menu} onSelect={openMenu}>
                Jump to
            </Menu.Item>
        </Menu>
    );
};

export default UserMenu;
