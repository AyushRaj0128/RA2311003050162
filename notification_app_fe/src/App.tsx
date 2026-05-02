import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  ThemeProvider,
  Toolbar,
  Typography,
  createTheme
} from "@mui/material";
import type { CampusNotification, TypeFilter } from "./types";
import { getAllNotifications, getNotifications } from "./services/notifications";
import { appLog } from "./services/logger";
import { useViewedNotifications } from "./hooks/useViewedNotifications";
import { getPriorityNotifications } from "./utils/priority";

type ViewMode = "priority" | "all";

const typeFilters: TypeFilter[] = ["All", "Placement", "Result", "Event"];
const priorityLimits = [10, 15, 20];
const allPageSizes = [10, 20, 30];

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#155e75"
    },
    secondary: {
      main: "#6d5dfc"
    },
    success: {
      main: "#168047"
    },
    warning: {
      main: "#b45309"
    },
    background: {
      default: "#f6f8fb",
      paper: "#ffffff"
    }
  },
  shape: {
    borderRadius: 8
  },
  typography: {
    fontFamily: [
      "Inter",
      "Segoe UI",
      "Roboto",
      "Arial",
      "sans-serif"
    ].join(",")
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: "0 8px 22px rgba(15, 23, 42, 0.08)"
        }
      }
    }
  }
});

function notificationColor(type: CampusNotification["Type"]) {
  if (type === "Placement") {
    return "success";
  }

  if (type === "Result") {
    return "secondary";
  }

  return "warning";
}

function shortId(id: string) {
  return id.length > 12 ? `${id.slice(0, 8)}...${id.slice(-4)}` : id;
}

interface NotificationCardProps {
  notification: CampusNotification;
  viewed: boolean;
  onView: (id: string) => void;
}

function NotificationCard({ notification, viewed, onView }: NotificationCardProps) {
  const color = notificationColor(notification.Type);

  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        borderLeft: 5,
        borderLeftColor: `${color}.main`
      }}
    >
      <CardActionArea onClick={() => onView(notification.ID)} sx={{ height: "100%" }}>
        <CardContent>
          <Stack spacing={1.25}>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Chip label={notification.Type} color={color} size="small" />
              <Chip
                label={viewed ? "Viewed" : "New"}
                color={viewed ? "default" : "primary"}
                size="small"
                variant={viewed ? "outlined" : "filled"}
              />
            </Stack>
            <Typography variant="h6" sx={{ fontSize: "1.05rem", wordBreak: "break-word" }}>
              {notification.Message}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {notification.Timestamp}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ wordBreak: "break-word" }}>
              {shortId(notification.ID)}
            </Typography>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>("priority");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("All");
  const [priorityLimit, setPriorityLimit] = useState(10);
  const [allPageSize, setAllPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState<CampusNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { viewedIds, markViewed, markManyViewed, resetViewed } = useViewedNotifications();

  const loadNotifications = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const response =
          viewMode === "priority"
            ? await getNotifications({ signal })
            : await getAllNotifications({
                notificationType: typeFilter === "All" ? undefined : typeFilter,
                signal
              });

        setNotifications(response);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") {
          return;
        }

        const message =
          requestError instanceof Error ? requestError.message : "Unable to load notifications.";
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [typeFilter, viewMode]
  );

  useEffect(() => {
    appLog("info", "page", "notifications application mounted");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadNotifications(controller.signal);

    return () => controller.abort();
  }, [loadNotifications]);

  const visibleNotifications = useMemo<CampusNotification[]>(() => {
    if (viewMode === "priority") {
      const filtered =
        typeFilter === "All"
          ? notifications
          : notifications.filter((notification) => notification.Type === typeFilter);

      return getPriorityNotifications(filtered, viewedIds, priorityLimit);
    }

    const start = (page - 1) * allPageSize;
    return notifications.slice(start, start + allPageSize);
  }, [allPageSize, notifications, page, priorityLimit, typeFilter, viewedIds, viewMode]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(notifications.length / allPageSize));
  }, [allPageSize, notifications.length]);

  useEffect(() => {
    if (viewMode === "all" && page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages, viewMode]);

  const newCount = visibleNotifications.filter((notification) => !viewedIds.has(notification.ID)).length;

  function handleViewChange(_: React.SyntheticEvent, value: ViewMode) {
    setViewMode(value);
    setPage(1);
    appLog("info", "page", `changed view to ${value}`);
  }

  function handleTypeChange(value: TypeFilter) {
    setTypeFilter(value);
    setPage(1);
    appLog("info", "component", `changed notification type filter to ${value}`);
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
        <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
          <Toolbar sx={{ minHeight: 72 }}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 1, sm: 2 }}
              alignItems={{ xs: "flex-start", sm: "center" }}
              justifyContent="space-between"
              sx={{ width: "100%" }}
            >
              <Box>
                <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>
                  Campus Notifications
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Priority inbox and notification stream
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip label={`${visibleNotifications.length} visible`} color="primary" variant="outlined" />
                <Chip label={`${newCount} new`} color={newCount ? "success" : "default"} />
              </Stack>
            </Stack>
          </Toolbar>
        </AppBar>

        <Container maxWidth="xl" sx={{ py: { xs: 2, md: 3 } }}>
          <Stack spacing={2.5}>
            <Box
              sx={{
                bgcolor: "background.paper",
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                px: { xs: 1.25, md: 2 },
                py: 1.25
              }}
            >
              <Tabs
                value={viewMode}
                onChange={handleViewChange}
                variant="scrollable"
                scrollButtons="auto"
                aria-label="notification views"
              >
                <Tab value="priority" label="Priority Inbox" />
                <Tab value="all" label="All Notifications" />
              </Tabs>
            </Box>

            <Box
              sx={{
                bgcolor: "background.paper",
                border: 1,
                borderColor: "divider",
                borderRadius: 2,
                p: { xs: 1.5, md: 2 }
              }}
            >
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="type-filter-label">Type</InputLabel>
                    <Select
                      labelId="type-filter-label"
                      label="Type"
                      value={typeFilter}
                      onChange={(event) => handleTypeChange(event.target.value as TypeFilter)}
                    >
                      {typeFilters.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="limit-label">{viewMode === "priority" ? "Top" : "Page size"}</InputLabel>
                    <Select
                      labelId="limit-label"
                      label={viewMode === "priority" ? "Top" : "Page size"}
                      value={viewMode === "priority" ? priorityLimit : allPageSize}
                      onChange={(event) => {
                        const value = Number(event.target.value);

                        if (viewMode === "priority") {
                          setPriorityLimit(value);
                        } else {
                          setAllPageSize(value);
                        }

                        setPage(1);
                        appLog("info", "component", `changed list size to ${event.target.value}`);
                      }}
                    >
                      {(viewMode === "priority" ? priorityLimits : allPageSizes).map((size) => (
                        <MenuItem key={size} value={size}>
                          {size}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                {viewMode === "all" ? (
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Stack direction="row" spacing={1}>
                      <Button
                        fullWidth
                        variant="outlined"
                        disabled={page === 1 || loading}
                        onClick={() => {
                          setPage((current) => Math.max(1, current - 1));
                          appLog("info", "component", "moved to previous notifications page");
                        }}
                      >
                        Previous
                      </Button>
                      <Button
                        fullWidth
                        variant="outlined"
                        disabled={loading || page >= totalPages}
                        onClick={() => {
                          setPage((current) => current + 1);
                          appLog("info", "component", "moved to next notifications page");
                        }}
                      >
                        Next
                      </Button>
                    </Stack>
                  </Grid>
                ) : null}
                <Grid size={{ xs: 12, md: viewMode === "all" ? 3 : 6 }}>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1} justifyContent="flex-end">
                    <Button
                      variant="contained"
                      disabled={!visibleNotifications.length}
                      onClick={() => markManyViewed(visibleNotifications.map((notification) => notification.ID))}
                    >
                      Mark Visible Viewed
                    </Button>
                    <Button variant="text" onClick={resetViewed}>
                      Reset Viewed
                    </Button>
                  </Stack>
                </Grid>
              </Grid>
            </Box>

            {viewMode === "all" ? (
              <Typography variant="body2" color="text.secondary">
                Page {page} of {totalPages} · {notifications.length} notifications loaded
              </Typography>
            ) : null}

            {error ? (
              <Alert
                severity="error"
                action={
                  <Button color="inherit" size="small" onClick={() => void loadNotifications()}>
                    Retry
                  </Button>
                }
              >
                {error}
              </Alert>
            ) : null}

            {loading ? (
              <Stack alignItems="center" sx={{ py: 8 }}>
                <CircularProgress />
              </Stack>
            ) : null}

            {!loading && !error ? (
              <>
                <Divider />
                {visibleNotifications.length ? (
                  <Grid container spacing={2}>
                    {visibleNotifications.map((notification) => (
                      <Grid key={notification.ID} size={{ xs: 12, sm: 6, lg: 4 }}>
                        <NotificationCard
                          notification={notification}
                          viewed={viewedIds.has(notification.ID)}
                          onView={markViewed}
                        />
                      </Grid>
                    ))}
                  </Grid>
                ) : (
                  <Box
                    sx={{
                      bgcolor: "background.paper",
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 2,
                      p: 4,
                      textAlign: "center"
                    }}
                  >
                    <Typography variant="h6">No notifications found</Typography>
                  </Box>
                )}
              </>
            ) : null}
          </Stack>
        </Container>
      </Box>
    </ThemeProvider>
  );
}
