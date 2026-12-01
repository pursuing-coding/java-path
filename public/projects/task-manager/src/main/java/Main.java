import java.io.IOException;
import java.nio.file.Path;

public class Main {
    public static void main(String[] args) {
        try {
            execute(new TaskStore(Path.of("data", "tasks.tsv")), args);
        } catch (IllegalArgumentException | IOException exception) {
            System.err.println(exception.getMessage());
            System.exit(1);
        }
    }

    private static void execute(TaskStore store, String[] args) throws IOException {
        if (args.length == 0 || args.length == 1 && args[0].equals("list")) {
            for (Task task : store.list()) {
                String status = task.done() ? "已完成" : "待办";
                System.out.printf("%d [%s] %s%n", task.id(), status, task.title());
            }
            return;
        }
        if (args.length == 2 && args[0].equals("add")) {
            Task task = store.add(args[1]);
            System.out.println("已新增：" + task.id());
            return;
        }
        if (args.length == 2 && args[0].equals("done")) {
            int id;
            try {
                id = Integer.parseInt(args[1]);
            } catch (NumberFormatException exception) {
                throw new IllegalArgumentException("任务编号必须是整数。");
            }
            if (!store.markDone(id)) throw new IllegalArgumentException("找不到任务：" + id);
            System.out.println("已完成：" + id);
            return;
        }
        throw new IllegalArgumentException("可用命令：list、add \"任务标题\"、done 编号");
    }
}
