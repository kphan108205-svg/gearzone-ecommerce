<script setup>
import { watch, onBeforeUnmount } from "vue";
import { useEditor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import {
	Bold,
	Italic,
	Strikethrough,
	Heading1,
	Heading2,
	Heading3,
	List,
	ListOrdered,
	Quote,
	Minus,
	Undo,
	Redo,
	Eraser,
	Code,
} from "@lucide/vue";

const props = defineProps({
	modelValue: {
		type: String,
		default: "",
	},
	placeholder: {
		type: String,
		default:
			"Nhập mô tả sản phẩm chi tiết dạng bài viết (hỗ trợ in đậm, tiêu đề, danh sách, trích dẫn)...",
	},
	error: {
		type: String,
		default: "",
	},
});

const emit = defineEmits(["update:modelValue"]);

const editor = useEditor({
	content: props.modelValue || "",
	extensions: [
		StarterKit.configure({
			heading: {
				levels: [1, 2, 3],
			},
		}),
	],
	editorProps: {
		attributes: {
			class:
				"focus:outline-none min-h-[160px] max-h-[360px] overflow-y-auto p-3.5 text-xs text-brand-text leading-relaxed",
		},
		transformPastedHTML: (html) => {
			return html.replace(/<a\b[^>]*>(.*?)<\/a>/gi, "$1");
		},
	},
	onUpdate: () => {
		if (editor.value) {
			const html = editor.value.getHTML();
			emit("update:modelValue", html === "<p></p>" ? "" : html);
		}
	},
});

watch(
	() => props.modelValue,
	(newValue) => {
		if (!editor.value) return;
		const isSame = editor.value.getHTML() === newValue;
		if (isSame) return;
		editor.value.commands.setContent(newValue || "", false);
	},
);

onBeforeUnmount(() => {
	if (editor.value) {
		editor.value.destroy();
	}
});
</script>

<template>
	<div
		class="rounded-xl border overflow-hidden transition-colors bg-[#0b0f19]"
		:class="
			error
				? 'border-rose-500'
				: 'border-brand-border focus-within:border-brand-red'
		"
	>
		<div
			v-if="editor"
			class="flex flex-wrap items-center gap-1 p-1.5 border-b border-brand-border/70 bg-brand-card/80 text-xs"
		>
			<!-- Heading 1, 2, 3 -->
			<button
				type="button"
				@click="editor.chain().focus().toggleHeading({ level: 1 }).run()"
				:class="
					editor.isActive('heading', { level: 1 })
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Tiêu đề 1 (H1)"
			>
				<Heading1 :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
				:class="
					editor.isActive('heading', { level: 2 })
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Tiêu đề 2 (H2)"
			>
				<Heading2 :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
				:class="
					editor.isActive('heading', { level: 3 })
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Tiêu đề 3 (H3)"
			>
				<Heading3 :size="15" />
			</button>

			<div class="h-4 w-px bg-brand-border/60 mx-1"></div>

			<!-- In đậm, In nghiêng, Gạch ngang -->
			<button
				type="button"
				@click="editor.chain().focus().toggleBold().run()"
				:class="
					editor.isActive('bold')
						? 'bg-brand-red text-white font-bold'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="In đậm (Ctrl+B)"
			>
				<Bold :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().toggleItalic().run()"
				:class="
					editor.isActive('italic')
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="In nghiêng (Ctrl+I)"
			>
				<Italic :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().toggleStrike().run()"
				:class="
					editor.isActive('strike')
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Gạch ngang chữ"
			>
				<Strikethrough :size="15" />
			</button>

			<div class="h-4 w-px bg-brand-border/60 mx-1"></div>

			<!-- Danh sách gạch đầu dòng & Đánh số -->
			<button
				type="button"
				@click="editor.chain().focus().toggleBulletList().run()"
				:class="
					editor.isActive('bulletList')
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Danh sách gạch đầu dòng"
			>
				<List :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().toggleOrderedList().run()"
				:class="
					editor.isActive('orderedList')
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Danh sách đánh số"
			>
				<ListOrdered :size="15" />
			</button>

			<div class="h-4 w-px bg-brand-border/60 mx-1"></div>

			<!-- Trích dẫn & Phân đoạn -->
			<button
				type="button"
				@click="editor.chain().focus().toggleBlockquote().run()"
				:class="
					editor.isActive('blockquote')
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Khối trích dẫn (Blockquote)"
			>
				<Quote :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().setHorizontalRule().run()"
				class="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors cursor-pointer flex items-center justify-center"
				title="Đường kẻ phân đoạn ngang"
			>
				<Minus :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().toggleCodeBlock().run()"
				:class="
					editor.isActive('codeBlock')
						? 'bg-brand-red text-white'
						: 'text-brand-muted hover:text-brand-text hover:bg-brand-border/40'
				"
				class="p-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
				title="Khối mã code / Cấu hình"
			>
				<Code :size="15" />
			</button>

			<div class="h-4 w-px bg-brand-border/60 mx-1"></div>

			<!-- Xóa định dạng & Undo / Redo -->
			<button
				type="button"
				@click="editor.chain().focus().unsetAllMarks().clearNodes().run()"
				class="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-border/40 transition-colors cursor-pointer flex items-center justify-center"
				title="Xóa định dạng"
			>
				<Eraser :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().undo().run()"
				:disabled="!editor.can().undo()"
				class="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-border/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center ml-auto"
				title="Hoàn tác (Ctrl+Z)"
			>
				<Undo :size="15" />
			</button>

			<button
				type="button"
				@click="editor.chain().focus().redo().run()"
				:disabled="!editor.can().redo()"
				class="p-1.5 rounded-lg text-brand-muted hover:text-brand-text hover:bg-brand-border/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center"
				title="Làm lại (Ctrl+Y)"
			>
				<Redo :size="15" />
			</button>
		</div>

		<editor-content :editor="editor" />
	</div>
</template>

<style scoped>
:deep(.tiptap) {
	min-height: 160px;
	outline: none;
	color: #e2e8f0;
	font-size: 0.8125rem;
	line-height: 1.6;
}

:deep(.tiptap p) {
	margin-bottom: 0.5rem;
}

:deep(.tiptap h1) {
	font-size: 1.3rem;
	font-weight: 800;
	color: #ffffff;
	margin-top: 0.8rem;
	margin-bottom: 0.4rem;
	border-bottom: 1px solid rgba(255, 255, 255, 0.1);
	padding-bottom: 0.25rem;
}

:deep(.tiptap h2) {
	font-size: 1.15rem;
	font-weight: 700;
	color: #00f0ff;
	margin-top: 0.7rem;
	margin-bottom: 0.35rem;
}

:deep(.tiptap h3) {
	font-size: 0.95rem;
	font-weight: 700;
	color: #ff2b4e;
	margin-top: 0.6rem;
	margin-bottom: 0.3rem;
}

:deep(.tiptap strong) {
	font-weight: 700;
	color: #ffffff;
}

:deep(.tiptap em) {
	font-style: italic;
	color: #cbd5e1;
}

:deep(.tiptap s) {
	text-decoration: line-through;
	color: #94a3b8;
}

:deep(.tiptap ul) {
	list-style-type: disc;
	padding-left: 1.35rem;
	margin-bottom: 0.5rem;
}

:deep(.tiptap ol) {
	list-style-type: decimal;
	padding-left: 1.35rem;
	margin-bottom: 0.5rem;
}

:deep(.tiptap li) {
	margin-bottom: 0.2rem;
}

:deep(.tiptap blockquote) {
	border-left: 3px solid #ff2b4e;
	padding: 0.3rem 0.75rem;
	margin: 0.5rem 0;
	color: #94a3b8;
	font-style: italic;
	background: rgba(255, 43, 78, 0.05);
	border-radius: 0 0.5rem 0.5rem 0;
}

:deep(.tiptap hr) {
	border: none;
	border-top: 1px solid rgba(255, 255, 255, 0.12);
	margin: 0.85rem 0;
}

:deep(.tiptap code) {
	background-color: rgba(255, 255, 255, 0.08);
	padding: 0.15rem 0.35rem;
	border-radius: 0.25rem;
	font-family: monospace;
	font-size: 0.75rem;
	color: #00f0ff;
}

:deep(.tiptap pre) {
	background: #070a11;
	border: 1px solid rgba(255, 255, 255, 0.1);
	border-radius: 0.5rem;
	padding: 0.6rem 0.85rem;
	margin: 0.5rem 0;
	overflow-x: auto;
}

:deep(.tiptap pre code) {
	background: transparent;
	padding: 0;
	color: #00f0ff;
}
</style>
