import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import static org.junit.jupiter.api.Assertions.*;

class TaskStoreTest {
    @TempDir
    Path folder;

    @Test
    void emptyDataStartsWithNoTasks() throws IOException {
        assertTrue(new TaskStore(folder.resolve("tasks.tsv")).list().isEmpty());
    }

    @Test
    void reloadKeepsTasksAndCompletion() throws IOException {
        Path data = folder.resolve("tasks.tsv");
        TaskStore store = new TaskStore(data);
        assertEquals(1, store.add("写 Java 练习").id());
        assertEquals(2, store.add("复核提交输出").id());
        assertTrue(store.markDone(1));

        assertEquals(List.of(
            new Task(1, "写 Java 练习", true),
            new Task(2, "复核提交输出", false)
        ), new TaskStore(data).list());
    }

    @Test
    void unknownTaskLeavesDataUnchanged() throws IOException {
        TaskStore store = new TaskStore(folder.resolve("tasks.tsv"));
        Task task = store.add("复习集合");
        assertFalse(store.markDone(100));
        assertEquals(List.of(task), store.list());
    }

    @Test
    void rejectsEmptyTitles() {
        TaskStore store = new TaskStore(folder.resolve("tasks.tsv"));
        assertThrows(IllegalArgumentException.class, () -> store.add("  "));
        assertThrows(IllegalArgumentException.class, () -> store.add("标题\n第二行"));
    }

    @Test
    void invalidDataIsNotOverwritten() throws IOException {
        Path data = folder.resolve("tasks.tsv");
        Files.writeString(data, "损坏的行");
        TaskStore store = new TaskStore(data);
        assertThrows(IOException.class, () -> store.add("新的任务"));
        assertEquals("损坏的行", Files.readString(data));
    }
}
