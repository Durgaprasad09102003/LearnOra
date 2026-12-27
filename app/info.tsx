export const info: Record<string, string[][]> = {
  about: [
    [
      "Learn. Build. Grow.",
      "Learnora teaches web development through explanations, editable examples and guided projects. Start with HTML, CSS and JavaScript before building React interfaces and connecting them to a server. The curriculum is under development. Module lists distinguish available material from planned work.",
    ],
  ],
  faq: [
    [
      "Do I need an account?",
      "Yes. Sign in and ask your administrator to assign courses to your account. Refresh Courses to see new assignments.",
    ],
    [
      "Where does code run?",
      "The playground runs code in a sandboxed browser frame. Download server examples and run them on your own machine. Avoid private credentials in practice work.",
    ],
    [
      "Why is a module marked planned?",
      "Its lessons have not yet been released. Progress counts published lessons only.",
    ],
    [
      "Can I take a quiz again?",
      "Yes. Use Mock tests to choose a course or module. Up to 40 recent attempts are kept.",
    ],
  ],
  privacy: [
    [
      "Information stored",
      "Guest preferences, notes, saved exercises and progress stay in local storage. Signed-in work, an email address, a salted password hash and session information are stored in MongoDB. The session cookie expires after seven days.",
    ],
    [
      "Control your data",
      "Sign out on shared devices. Clear site storage to remove local guest data. Account records remain on the database until removed by the operator. Contact the operator to request deletion.",
    ],
    [
      "Email",
      "Account links and support requests are handled by the configured email provider. Do not send secrets or sensitive information in support requests.",
    ],
  ],
  terms: [
    [
      "Using the learning environment",
      "Use the playground for learning. Only run code you understand. Avoid sharing credentials or other private information. Keep your own backup of project work.",
    ],
    [
      "Learning records",
      "Lesson and project completion are self-reported. Mock test scores are practice feedback. They do not represent an accredited qualification.",
    ],
    [
      "Publishing",
      "Publish only material you have permission to share. Administrators can remove content or suspend account access for misuse.",
    ],
  ],
};
export default function Info({ name }: { name: string }) {
  return (
    <article>
      {info[name].map(([question, answer]) => (
        <section key={question}>
          <h2>{question}</h2>
          <p>{answer}</p>
        </section>
      ))}
    </article>
  );
}
