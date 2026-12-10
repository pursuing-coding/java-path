window.LESSON_CONTENT_LEVEL2 = [
  {
    id: "level2-if-else",
    revisedTask: true,
    practiceHint: "先判断 30，再判断 15。反过来写，30 会先被 >= 15 的分支接住。",
    runCases: [
      {"label": "舒适区间", "stdin": "22", "expectedOutput": "天气舒适"},
      {"label": "炎热边界", "stdin": "30", "expectedOutput": "天气炎热"},
      {"label": "舒适下界", "stdin": "15", "expectedOutput": "天气舒适"},
      {"label": "低于边界", "stdin": "14", "expectedOutput": "注意保暖"}
    ],
    title: "if-else 条件分支",
    subtitle: "让程序根据条件走不同路线",
    intro: [
      "程序并不总是从上到下一条路走到底。很多时候，它要先判断一件事是否成立，再决定接下来执行哪段代码。比如分数是否及格、余额是否足够、年龄是否达到要求，这些都适合用 if-else 表达。",
      "if 后面的条件必须是 boolean 结果，也就是 true 或 false。条件为 true 时执行 if 代码块；条件为 false 时跳过 if，转去 else 或后面的代码。",
      "当选择不止两种时，可以使用 else if 继续判断。Java 会从上往下检查条件，一旦某个条件成立，就执行对应代码块，并跳过后面的分支。"
    ],
    syntax: [
      "基本格式：if (条件) { 条件成立时执行的代码 }。",
      "二选一格式：if (条件) { ... } else { ... }。",
      "多选一格式：if (条件1) { ... } else if (条件2) { ... } else { ... }。",
      "条件表达式通常来自比较运算：score >= 60、age < 18、name.equals(\"Java\")。",
      "即使代码块里只有一行，也建议写上花括号，后面添加代码时不容易出错。",
      "多个条件有顺序要求时，把更具体、更严格的条件放在前面，例如 score >= 90 应该写在 score >= 60 之前。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        int score = 76;

        if (score >= 90) {
            System.out.println("优秀");
        } else if (score >= 60) {
            System.out.println("通过");
        } else {
            System.out.println("需要复习");
        }
    }
}`,
    task: "从标准输入读一个整数温度。30 及以上输出「天气炎热」，15 到 29 输出「天气舒适」，低于 15 输出「注意保暖」。只输出一行。",
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int temperature = input.nextInt();

        // TODO: 使用 if、else if、else 完成判断
    }
}`,
    answerCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int temperature = input.nextInt();

        if (temperature >= 30) {
            System.out.println("天气炎热");
        } else if (temperature >= 15) {
            System.out.println("天气舒适");
        } else {
            System.out.println("注意保暖");
        }
    }
}`,
    checks: [
      "是否使用了 if、else if、else 三个分支。",
      "temperature 为 30 或更高时是否输出“天气炎热”。",
      "temperature 为 15 到 29 时是否输出“天气舒适”。",
      "temperature 低于 15 时是否输出“注意保暖”。",
      "每个代码块是否使用了成对的花括号。"
    ],
    commonMistakes: [
      "把判断顺序写反：先写 temperature >= 15，会让 30 以上的温度也进入“天气舒适”。",
      "把比较写成赋值，例如 if (temperature = 30)，这在 Java 中不是合法的 boolean 条件。",
      "忘记 else，导致多个 if 同时判断，输出可能不止一行。",
      "中文标点混入代码，例如使用中文括号或中文分号。"
    ],
    sources: [
      {
        title: "Oracle Java Tutorials: The if-then and if-then-else Statements",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/if.html"
      },
      {
        title: "Oracle Java Tutorials: Control Flow Statements",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/flow.html"
      }
    ]
  },
  {
    id: "level2-switch-expression",
    revisedTask: true,
    practiceHint: "用 default 处理未知等级，赋值语句右花括号后还有分号。",
    runCases: [
      {"label": "白银", "stdin": "2", "expectedOutput": "白银会员"},
      {"label": "青铜", "stdin": "1", "expectedOutput": "青铜会员"},
      {"label": "黄金", "stdin": "3", "expectedOutput": "黄金会员"},
      {"label": "未知等级", "stdin": "8", "expectedOutput": "普通访客"}
    ],
    title: "switch 表达式",
    subtitle: "把固定选项的多分支写得更清楚",
    intro: [
      "当你要根据一个固定值选择结果时，switch 往往比一长串 else if 更清晰。比如星期几、菜单编号、等级代号、方向指令，这类值通常只有有限几个可能。",
      "现代 Java 支持 switch 表达式。它可以直接算出一个值，然后赋给变量。箭头写法 case 值 -> 结果 会在匹配后停止，不需要像旧式 switch 那样手写 break 来防止继续向下执行。",
      "switch 表达式需要覆盖所有可能情况。对初学者来说，最稳妥的方式是在最后写 default，处理没有被前面 case 匹配到的值。"
    ],
    syntax: [
      "基本表达式格式：String text = switch (value) { case 1 -> \"一\"; default -> \"其他\"; };。",
      "多个 case 可以合并：case 1, 2, 3 -> \"工作日\"。",
      "箭头右侧可以是一个表达式，也可以是抛出异常的语句。",
      "如果箭头右侧需要写多行代码，要使用代码块，并用 yield 给出表达式结果。",
      "switch 表达式末尾的右花括号后面通常还有一个分号，因为它是赋值语句的一部分。",
      "适合 switch 的值包括 int、char、String、enum 等常见固定类型。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        int day = 3;

        String message = switch (day) {
            case 1, 2, 3, 4, 5 -> "工作日";
            case 6, 7 -> "周末";
            default -> "未知日期";
        };

        System.out.println(message);
    }
}`,
    task: "从标准输入读一个整数会员等级。用 switch 表达式将 1、2、3 分别转成青铜会员、白银会员、黄金会员，其他输入输出普通访客。",
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int level = input.nextInt();

        String title = switch (level) {
            // TODO: 在这里补全 case
        };

        System.out.println(title);
    }
}`,
    answerCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int level = input.nextInt();

        String title = switch (level) {
            case 1 -> "青铜会员";
            case 2 -> "白银会员";
            case 3 -> "黄金会员";
            default -> "普通访客";
        };

        System.out.println(title);
    }
}`,
    checks: [
      "是否使用 switch 表达式给 title 赋值。",
      "case 1、case 2、case 3 是否分别返回正确文本。",
      "是否包含 default 分支。",
      "switch 表达式结束后是否有分号。",
      "是否避免了旧式 case 冒号加 break 的混用写法。"
    ],
    commonMistakes: [
      "忘记 default，导致 switch 表达式没有覆盖所有输入。",
      "漏写 switch 赋值语句末尾的分号。",
      "把 -> 写成 =>，这是 JavaScript 等语言里的习惯，不是 Java 的 switch 箭头。",
      "在箭头右侧写多行代码却没有使用 yield 返回结果。"
    ],
    sources: [
      {
        title: "Oracle Java SE 21: Switch Expressions",
        url: "https://docs.oracle.com/en/java/javase/21/language/switch-expressions-and-statements.html"
      },
      {
        title: "Oracle Java Tutorials: The switch Statement",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/switch.html"
      }
    ]
  },
  {
    id: "level2-while-loop",
    revisedTask: true,
    practiceHint: "先手算 n = 1。循环如果用了 `< n`，最后一个数会被漏掉；注意前缀 `总和: ` 是英文冒号加空格。",
    runCases: [
      {"label": "包含最后一个数", "stdin": "5", "expectedOutput": "总和: 15"},
      {"label": "空循环", "stdin": "0", "expectedOutput": "总和: 0"},
      {"label": "一次循环", "stdin": "1", "expectedOutput": "总和: 1"},
      {"label": "换一个上限", "stdin": "8", "expectedOutput": "总和: 36"}
    ],
    title: "while 循环",
    subtitle: "条件成立时重复执行",
    intro: [
      "while 循环适合处理“还不知道要重复多少次，但知道什么时候该停”的任务。比如余额还没扣完就继续扣、输入不合法就继续提示、数字还没增长到目标就继续累加。",
      "while 会先判断条件，再决定是否执行循环体。如果第一次判断就是 false，循环体一次也不会执行。",
      "写 while 时要特别关注循环变量的变化。如果条件永远不会变成 false，程序就会一直运行下去，形成死循环。"
    ],
    syntax: [
      "基本格式：while (条件) { 循环体 }。",
      "条件必须能得到 boolean 结果，例如 count <= 5。",
      "循环体里通常要更新条件相关的变量，例如 count++、left -= 2。",
      "先判断再执行：条件一开始不成立时，循环体执行 0 次。",
      "while (true) 可以写无限循环，但通常要配合 break 或明确的退出逻辑。",
      "适合用 while 的场景：等待条件满足、重复读取输入、按状态推进流程。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        int count = 1;

        while (count <= 3) {
            System.out.println("第 " + count + " 次练习");
            count++;
        }
    }
}`,
    task: "读取整数 n（0 到 1000），用 while 计算 1 到 n 的总和，输出「总和: 」和计算结果。n 为 0 时总和为 0。",
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int limit = input.nextInt();
        int number = 1;
        int sum = 0;

        // TODO: 使用 while 循环累加 1 到 limit

        System.out.println("总和: " + sum);
    }
}`,
    answerCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int limit = input.nextInt();
        int number = 1;
        int sum = 0;

        while (number <= limit) {
            sum += number;
            number++;
        }

        System.out.println("总和: " + sum);
    }
}`,
    checks: [
      "是否使用 while 循环，而不是手动写 5 次加法。",
      "循环条件是否覆盖 1 到 n，n 为 0 时是否跳过循环。",
      "sum 是否在循环中累加 number。",
      "number 是否在循环中更新，避免死循环。",
      "输入 5 时输出是否为“总和: 15”。"
    ],
    commonMistakes: [
      "忘记 number++，导致 while 条件一直成立。",
      "把条件写成 number < 5，只累加到 4。",
      "在循环内部重新声明 int sum = 0，导致每次循环都把总和清零。",
      "把输出语句放进循环里，导致打印多次中间结果。"
    ],
    sources: [
      {
        title: "Oracle Java Tutorials: The while and do-while Statements",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/while.html"
      },
      {
        title: "Oracle Java Tutorials: Control Flow Statements",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/flow.html"
      }
    ]
  },
  {
    id: "level2-for-loop",
    practiceHint: "确认终点 10 有被打印。先在纸上写出循环变量每次的值。",
    runCases: [
      {"label": "每行一个偶数", "stdin": "", "expectedOutput": "2\n4\n6\n8\n10"}
    ],
    title: "for 循环",
    subtitle: "固定次数的重复更紧凑",
    intro: [
      "for 循环常用于“明确知道循环次数”的任务。比如打印 1 到 10、遍历一组编号、重复执行 8 次训练。它把初始化、条件判断、每轮更新放在同一行，读起来更集中。",
      "最常见的 for 写法包含三部分：先设置计数器，再判断是否继续，最后更新计数器。循环体每执行一轮，更新表达式就会执行一次。",
      "for 循环和 while 循环能做很多相同的事。区别不在能力，而在表达意图：固定次数、按序号推进时，for 往往更合适。"
    ],
    syntax: [
      "基本格式：for (初始化; 条件; 更新) { 循环体 }。",
      "初始化通常只执行一次，例如 int i = 1。",
      "条件在每轮循环前判断，例如 i <= 5。",
      "更新在每轮循环体结束后执行，例如 i++。",
      "循环变量 i 通常只在 for 循环内部使用，离开循环后就不能再访问。",
      "注意边界：i < 5 和 i <= 5 的循环次数不同。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 3; i++) {
            System.out.println("当前编号: " + i);
        }
    }
}`,
    task: "用 for 输出 2、4、6、8、10，每行一个数。可以直接按步长加 2，也可以在循环里筛偶数。",
    starterCode: `public class Main {
    public static void main(String[] args) {
        // TODO: 使用 for 循环输出 2 到 10 之间的偶数
    }
}`,
    answerCode: `public class Main {
    public static void main(String[] args) {
        for (int number = 2; number <= 10; number += 2) {
            System.out.println(number);
        }
    }
}`,
    checks: [
      "是否使用 for 循环。",
      "循环是否从 2 开始。",
      "循环是否包含 10。",
      "每轮是否让数字增加 2。",
      "输出是否为 2、4、6、8、10，各占一行。"
    ],
    commonMistakes: [
      "把条件写成 number < 10，导致 10 没有输出。",
      "使用 number++，输出了奇数或多余数字。",
      "把 System.out.println 写在循环外，只输出最后一个值。",
      "循环变量名字前后不一致，例如声明 i 却打印 number。"
    ],
    sources: [
      {
        title: "Oracle Java Tutorials: The for Statement",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/for.html"
      },
      {
        title: "Oracle Java Tutorials: Expressions, Statements, and Blocks",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/expressions.html"
      }
    ]
  },
  {
    id: "level2-break-continue",
    practiceHint: "先检查是否该结束，再决定当前这一轮要不要跳过。",
    runCases: [
      {"label": "跳过奇数并提前停止", "stdin": "", "expectedOutput": "2\n4\n6"}
    ],
    title: "循环的中断与继续",
    subtitle: "提前结束或跳过本轮循环",
    intro: [
      "循环不一定每次都要完整跑到自然结束。遇到目标后可以提前停止，遇到不想处理的数据可以跳过这一轮。break 和 continue 就是用来控制循环节奏的两个关键字。",
      "break 表示直接结束当前循环，跳到循环后面的代码继续执行。比如找到第一个合格结果后，就没有必要继续搜索。",
      "continue 表示跳过当前这一轮循环体剩下的代码，直接进入下一轮判断和更新。比如只处理偶数，遇到奇数时就可以 continue。"
    ],
    syntax: [
      "break：结束离它最近的一层循环或 switch。",
      "continue：跳过离它最近的一层循环的本轮剩余代码。",
      "break 常和 if 搭配：if (found) { break; }。",
      "continue 常用于过滤：if (不需要处理) { continue; }。",
      "在嵌套循环里，普通 break 只跳出内层循环，不会自动跳出所有循环。",
      "过度使用 break 和 continue 会让流程难读，先让条件清晰，再决定是否需要它们。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 6; i++) {
            if (i == 3) {
                continue;
            }

            if (i == 5) {
                break;
            }

            System.out.println(i);
        }
    }
}`,
    task: "遍历 1 到 10。用 continue 跳过奇数，遇到大于 6 的数就用 break 结束。每行打印一个保留下来的数。",
    starterCode: `public class Main {
    public static void main(String[] args) {
        for (int number = 1; number <= 10; number++) {
            // TODO: 如果 number 大于 6，结束循环

            // TODO: 如果 number 是奇数，跳过本轮

            System.out.println(number);
        }
    }
}`,
    answerCode: `public class Main {
    public static void main(String[] args) {
        for (int number = 1; number <= 10; number++) {
            if (number > 6) {
                break;
            }

            if (number % 2 != 0) {
                continue;
            }

            System.out.println(number);
        }
    }
}`,
    checks: [
      "是否使用 break 在 number 大于 6 时结束循环。",
      "是否使用 continue 跳过奇数。",
      "是否使用 number % 2 判断奇偶。",
      "是否只输出 2、4、6。",
      "break 判断是否放在输出语句之前。"
    ],
    commonMistakes: [
      "把 break 和 continue 的作用记反。",
      "先输出再判断 number > 6，导致 8 或其他数字被打印出来。",
      "用 number % 2 == 0 时 continue，反而跳过了偶数。",
      "以为 continue 会结束整个循环，其实它只结束当前这一轮。"
    ],
    sources: [
      {
        title: "Oracle Java Tutorials: Branching Statements",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/branch.html"
      },
      {
        title: "Oracle Java Tutorials: The for Statement",
        url: "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/for.html"
      }
    ]
  },
  {
    id: "level2-method-basics",
    practiceHint: "把打印移进方法，再从 main 调用。方法体和方法调用在不同位置。",
    runCases: [
      {"label": "调用方法输出欢迎语", "stdin": "", "expectedOutput": "欢迎进入方法世界"}
    ],
    title: "方法入门",
    subtitle: "把一段代码打包成可复用动作",
    intro: [
      "方法可以把一段有名字的代码打包起来，需要时再调用。它能减少重复，让 main 方法不至于塞满所有细节。",
      "初学时可以先把方法理解为“一个会做事的小工具”。例如 printLine() 负责打印分隔线，sayHello() 负责打招呼。main 方法只需要调用它们，不必重复写内部细节。",
      "在当前单文件练习里，我们通常把辅助方法写成 static，这样 main 这个 static 方法可以直接调用它。"
    ],
    syntax: [
      "方法定义通常包含：修饰符、static、返回类型、方法名、参数列表、方法体。",
      "没有返回值的方法使用 void。",
      "方法名建议使用小驼峰命名，例如 printMenu、sayHello。",
      "调用方法时写方法名和括号，例如 printLine();。",
      "方法可以定义在 class 内部，但不能定义在另一个方法内部。",
      "main 方法也是一个方法，只是它是 Java 程序的入口。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        printLine();
        System.out.println("欢迎学习 Java");
        printLine();
    }

    static void printLine() {
        System.out.println("----------");
    }
}`,
    task: "声明一个不接收参数、没有返回值的方法，在里面打印样例中的欢迎语。让 main 调用它一次。",
    starterCode: `public class Main {
    public static void main(String[] args) {
        // TODO: 调用 printWelcome 方法
    }

    // TODO: 在这里定义 printWelcome 方法
}`,
    answerCode: `public class Main {
    public static void main(String[] args) {
        printWelcome();
    }

    static void printWelcome() {
        System.out.println("欢迎进入方法世界");
    }
}`,
    checks: [
      "是否定义了 static void printWelcome() 方法。",
      "printWelcome 方法是否写在 class 内部、main 方法外部。",
      "main 方法中是否调用了 printWelcome();。",
      "是否输出“欢迎进入方法世界”。",
      "方法名定义和调用是否完全一致。"
    ],
    commonMistakes: [
      "把 printWelcome 方法写进 main 方法内部，Java 不允许这样定义普通方法。",
      "定义方法时写了参数，调用时却没有传参。",
      "忘记在 main 中调用方法，导致方法虽然存在但没有执行。",
      "方法名大小写不一致，例如 printwelcome 和 printWelcome。"
    ],
    sources: [
      {
        title: "Oracle Java Tutorials: Defining Methods",
        url: "https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html"
      },
      {
        title: "Oracle Java Tutorials: Classes",
        url: "https://docs.oracle.com/javase/tutorial/java/javaOO/classes.html"
      }
    ]
  },
  {
    id: "level2-parameters-return-values",
    revisedTask: true,
    practiceHint: "计算方法只负责 `return`，不在里面打印。试一下负数和 0，注意前缀 `翻倍后: ` 是英文冒号加空格。",
    runCases: [
      {"label": "普通输入", "stdin": "7", "expectedOutput": "翻倍后: 14"},
      {"label": "负数", "stdin": "-4", "expectedOutput": "翻倍后: -8"},
      {"label": "零", "stdin": "0", "expectedOutput": "翻倍后: 0"}
    ],
    title: "参数与返回值",
    subtitle: "给方法输入数据，让方法交回结果",
    intro: [
      "只有固定动作的方法还不够灵活。参数能让调用者把数据传给方法，返回值能让方法把计算结果交回调用者。",
      "参数写在方法名后面的括号里，像方法的输入口。返回类型写在方法名前面，告诉 Java 这个方法执行完会交回什么类型的值。",
      "return 会结束当前方法，并把后面的值返回出去。对于有返回值的方法，所有正常执行路径都应该能走到 return。"
    ],
    syntax: [
      "带参数的方法：static void greet(String name) { ... }。",
      "带返回值的方法：static int add(int a, int b) { return a + b; }。",
      "调用时传入的值叫实参，方法定义中接收的变量叫形参。",
      "返回值可以保存到变量里：int result = add(3, 4);。",
      "void 方法可以单独写 return; 提前结束，但不能 return 一个值。",
      "返回类型必须和 return 后面的值兼容，例如 int 方法不能直接 return \"文本\"。"
    ],
    exampleCode: `public class Main {
    public static void main(String[] args) {
        int total = add(8, 5);
        System.out.println("结果: " + total);
    }

    static int add(int a, int b) {
        return a + b;
    }
}`,
    task: "从标准输入读一个整数（-1000 到 1000），用接收 int、返回 int 的方法计算它的两倍。main 输出样例格式的一行。",
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int number = input.nextInt();
        // TODO: 调用计算方法并输出结果。
    }

    // TODO: 定义 doubleNumber 方法
}`,
    answerCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int number = input.nextInt();
        int result = doubleNumber(number);
        System.out.println("翻倍后: " + result);
    }

    static int doubleNumber(int number) {
        return number * 2;
    }
}`,
    checks: [
      "doubleNumber 是否接收一个 int 参数。",
      "doubleNumber 的返回类型是否为 int。",
      "方法内部是否使用 return number * 2。",
      "main 是否用读到的值调用计算方法。",
      "输入 7 时是否输出“翻倍后: 14”。"
    ],
    commonMistakes: [
      "把方法返回类型写成 void，却又想返回计算结果。",
      "在 doubleNumber 内部只打印结果，没有 return，导致调用者拿不到值。",
      "调用方法时漏写参数，例如 doubleNumber()。",
      "return 后面的表达式类型和方法声明的返回类型不一致。"
    ],
    sources: [
      {
        title: "Oracle Java Tutorials: Passing Information to a Method or a Constructor",
        url: "https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html"
      },
      {
        title: "Oracle Java Tutorials: Returning a Value from a Method",
        url: "https://docs.oracle.com/javase/tutorial/java/javaOO/returnvalue.html"
      }
    ]
  },
  {
    id: "level2-recursion-intro",
    revisedTask: true,
    practiceHint: "先读取一条并正确判断，再把读取和判断放进循环。用一个方法判断是否及格，便于单独检查 59 和 60。",
    runCases: [
      {"label": "临界值", "stdin": "4\n59 60 0 85", "expectedOutput": "成绩条数：4\n及格人数：2"},
      {"label": "空成绩单", "stdin": "0", "expectedOutput": "成绩条数：0\n及格人数：0"},
      {"label": "全部及格", "stdin": "3\n60 85 100", "expectedOutput": "成绩条数：3\n及格人数：3"},
      {"label": "全部未及格", "stdin": "2\n0 59", "expectedOutput": "成绩条数：2\n及格人数：0"}
    ],
    title: "独立练习：成绩汇总",
    subtitle: "把输入、循环、分支和方法连成完整程序",
    intro: [
      "前面几关分别练了条件分支、循环和自定义方法，这一关要把它们从空白 `main` 串成一个完整的小程序。拿到需求后先别急着写循环，先理清输入顺序：第一个数字是条数 `n`，后面紧跟 `n` 个成绩。",
      "写统计程序时，先把「计数值」在循环外初始化为 0（例如 `int passing = 0;`），再在每轮读取一个成绩并决定是否累加。这样即使 `n` 是 0（空成绩单），循环执行 0 次，输出依然正确。",
      "把「判断是否及格」单独抽成 `static boolean isPassing(int score)`，可以让 `main` 的主流程保持清晰，也方便你聚焦核对 59 和 60 这类临界值。"
    ],
    syntax: [
      "先读入条数 `int count = input.nextInt();`，再用 `for (int i = 0; i < count; i++)` 精确读取 `count` 个成绩。",
      "计数器变量 `int passing = 0;` 必须声明在循环外面，否则每轮都会被重置。",
      "用 `static boolean isPassing(int score)` 封装判定逻辑，返回 `score >= 60`。",
      "边界值 `60` 属于及格，所以判断条件要写 `>= 60` 而不是 `> 60`。",
      "当 `count == 0` 时循环体不会执行，程序直接输出 `成绩条数：0` 和 `及格人数：0`。"
    ],
    exampleCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int days = input.nextInt();
        int warmDays = 0;

        for (int i = 0; i < days; i++) {
            int temp = input.nextInt();
            if (isAboveZero(temp)) {
                warmDays++;
            }
        }

        System.out.println("记录天数：" + days);
        System.out.println("零上天数：" + warmDays);
    }

    static boolean isAboveZero(int value) {
        return value > 0;
    }
}`,
    task: "从空白 `main` 写成绩汇总。先读成绩条数 `n`（0 到 100），再读 `n` 个 0 到 100 的成绩。输出有效条数和及格人数，各占一行。60 分也及格。",
    starterCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
    }
}`,
    answerCode: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        int count = input.nextInt();
        int passing = 0;
        for (int i = 0; i < count; i++) {
            if (isPassing(input.nextInt())) {
                passing++;
            }
        }
        System.out.println("成绩条数：" + count);
        System.out.println("及格人数：" + passing);
    }

    static boolean isPassing(int score) {
        return score >= 60;
    }
}`,
    checks: [
      "先读取成绩条数 `n`，再循环读取恰好 `n` 个成绩。",
      "60 分算及格，59 分不算及格。",
      "空成绩单（`n = 0`）时输出条数 0、及格人数 0。",
      "将及格判断抽成单独的静态方法（如 `isPassing`）。",
      "输出标签为中文冒号「成绩条数：」与「及格人数：」，各占一行。"
    ],
    commonMistakes: [
      "把及格条件写成 `score > 60`，导致刚好 60 分的学生被漏掉。",
      "把 `int passing = 0;` 写进 `for` 循环内部，导致每轮计数清零。",
      "循环条件误写成 `i <= count`，多读一次输入触发 `NoSuchElementException`。",
      "把循环后的打印语句写进循环体，导致每读一个成绩就打印一次。"
    ],
    extra: "选学递归：方法可以调用自身。以阶乘为例，`0!` 和 `1!` 都是 `1`，较大的 `n` 可通过 `n * factorial(n - 1)` 缩小问题。递归写法要确保有明确的终止条件，并且 `int` 只够容纳 `0!` 到 `12!`。",
    sources: [
      {
        title: "Oracle Java Tutorials: Defining Methods",
        url: "https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html"
      },
      {
        title: "Oracle Java Tutorials: Returning a Value from a Method",
        url: "https://docs.oracle.com/javase/tutorial/java/javaOO/returnvalue.html"
      }
    ]
  }
];
