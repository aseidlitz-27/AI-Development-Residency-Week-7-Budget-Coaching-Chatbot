import { redirect } from "next/navigation";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import { createClient } from "@/lib/supabase/server";
import ChatClient from "@/components/chat/ChatClient";

const BUDGET_APP_URL = "https://week-3-adhd-budgeting-app-seven.vercel.app";

export default async function ChatPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/chat");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100dvh", bgcolor: "background.default" }}>
      <AppBar position="static" color="primary" elevation={0}>
        <Toolbar sx={{ gap: 2, flexWrap: "wrap" }}>
          <Typography variant="h3" component="h1" sx={{ flexGrow: 1, color: "primary.contrastText" }}>
            Budget Coach
          </Typography>
          <Link
            href={BUDGET_APP_URL}
            target="_blank"
            rel="noopener"
            sx={{ color: "primary.contrastText" }}
          >
            Open my budgeting app
          </Link>
          <form action="/auth/signout" method="post">
            <Button type="submit" size="small" sx={{ color: "primary.contrastText" }}>
              Log out
            </Button>
          </form>
        </Toolbar>
      </AppBar>
      <ChatClient userEmail={user.email ?? undefined} />
    </Box>
  );
}
