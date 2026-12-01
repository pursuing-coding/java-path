import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

final class TaskStore {
    private final Path file;

    TaskStore(Path file) {
        this.file = file.toAbsolutePath();
    }

    List<Task> list() throws IOException {
        List<String> lines;
        try {
            lines = Files.readAllLines(file);
        } catch (NoSuchFileException exception) {
            return new ArrayList<>();
        }

        List<Task> tasks = new ArrayList<>();
        Set<Integer> ids = new HashSet<>();
        for (int i = 0; i < lines.size(); i++) {
            String[] row = lines.get(i).split("\t", -1);
            try {
                int id = Integer.parseInt(row[0]);
                if (row.length != 3 || id < 1 || !ids.add(id) ||
                        !row[1].equals("todo") && !row[1].equals("done")) {
                    throw new IllegalArgumentException();
                }
                tasks.add(new Task(id, validTitle(row[2]), row[1].equals("done")));
            } catch (IllegalArgumentException exception) {
                throw new IOException("数据文件第 " + (i + 1) + " 行格式有误，已保留原文件。", exception);
            }
        }
        return tasks;
    }

    Task add(String title) throws IOException {
        String cleaned = validTitle(title);
        List<Task> tasks = list();
        int lastId = 0;
        for (Task task : tasks) lastId = Math.max(lastId, task.id());
        if (lastId == Integer.MAX_VALUE) throw new IOException("任务编号已用完。");

        Task task = new Task(lastId + 1, cleaned, false);
        tasks.add(task);
        save(tasks);
        return task;
    }

    boolean markDone(int id) throws IOException {
        List<Task> tasks = list();
        for (int i = 0; i < tasks.size(); i++) {
            Task task = tasks.get(i);
            if (task.id() == id) {
                if (!task.done()) {
                    tasks.set(i, new Task(task.id(), task.title(), true));
                    save(tasks);
                }
                return true;
            }
        }
        return false;
    }

    private static String validTitle(String title) {
        String cleaned = title.strip();
        if (cleaned.isEmpty() || cleaned.contains("\t") || cleaned.contains("\n") || cleaned.contains("\r")) {
            throw new IllegalArgumentException("标题需有内容，且只能占一行。");
        }
        return cleaned;
    }

    private void save(List<Task> tasks) throws IOException {
        List<String> rows = new ArrayList<>();
        for (Task task : tasks) {
            String status = task.done() ? "done" : "todo";
            rows.add(task.id() + "\t" + status + "\t" + task.title());
        }

        Files.createDirectories(file.getParent());
        Path temp = Files.createTempFile(file.getParent(), "tasks-", ".tmp");
        try {
            Files.write(temp, rows);
            try {
                Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException exception) {
                Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
            }
        } finally {
            Files.deleteIfExists(temp);
        }
    }
}
