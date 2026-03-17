import ShareViewer from "./ShareViewer";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function SharePage({ params }: Props) {
  const { slug } = await params;
  return <ShareViewer slug={slug} />;
}
