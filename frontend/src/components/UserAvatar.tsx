import { Avatar, AvatarProps } from "@mui/material";

interface UserAvatarProps extends Omit<AvatarProps, "src" | "children"> {
  src?: string | null;
  username?: string;
  size?: number;
}

const UserAvatar = ({
  src,
  username,
  size = 40,
  sx,
  ...rest
}: UserAvatarProps) => {
  const initial = username?.charAt(0)?.toUpperCase() ?? "?";

  return (
    <Avatar
      src={src ?? undefined}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        fontWeight: 700,
        ...sx,
      }}
      {...rest}
    >
      {!src && initial}
    </Avatar>
  );
};

export default UserAvatar;
